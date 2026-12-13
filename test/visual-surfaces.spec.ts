import { expect, it, vi } from 'vitest'
import {
  createMotionSurface,
  bindMotionSurface,
  type MotionSurfaceAdapter,
  type MotionGlass,
  type MotionDecoration,
} from '../packages/core/src/experimental.js'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { webMotionSurface } from '../packages/web/src/motion-surface.js'
import { installMotionFeatures } from '../packages/web/src/motion-features.js'
import { glass } from '../packages/web/src/features/effects.js'
import { gradient } from '../packages/web/src/features/paint.js'
import { reviveDetachedEffects } from '../packages/web/src/detached-effects.js'
vi.mock('@rafaelaugusto/jolt/web/glass', async (original) =>
  (await import('./jolt-web-owner.js')).ownerMethods(await original(), ['glass']),
)
vi.mock('@rafaelaugusto/jolt/web/effects', async (original) =>
  (await import('./jolt-web-owner.js')).ownerMethods(await original(), [
    'particles',
    'confetti',
    'gradient',
  ]),
)

installMotionFeatures([glass, gradient])
const webSurface = (owner: object, target: object) =>
  webMotionSurface(owner as WebRuntime, target as HTMLElement, () => true).adapter

function backend(supported: boolean) {
  const complete = () => ({ finished: Promise.resolve(true), stop: vi.fn() })
  const releaseGlass = vi.fn(),
    releaseParticles = vi.fn(),
    releaseConfetti = vi.fn()
  const glassSet = vi.fn(),
    glassAnimate = vi.fn(complete)
  const adapter: MotionSurfaceAdapter = {
    animate: complete,
    set: complete,
    supports: (kind) => supported && kind === 'glass',
    glass: (options) => ({
      animate: glassAnimate,
      set: glassSet,
      stop: vi.fn(),
      snapshot: () => ({
        amount: options?.amount ?? 1,
        appliedAmount: supported ? (options?.amount ?? 1) : 0,
        backend: supported ? 'css-backdrop-filter' : 'none',
        ...(supported ? {} : { reason: 'unsupported' as const }),
        attached: true,
      }),
      dispose: releaseGlass,
    }),
    particles: () => ({ supported, dispose: releaseParticles }),
    confetti: () => ({ supported, dispose: releaseConfetti }),
  }
  return { adapter, releaseGlass, releaseParticles, releaseConfetti, glassSet, glassAnimate }
}

it('validates glass the same way on every renderer before reaching the backend', () => {
  const surface = createMotionSurface(),
    host = backend(true)
  const release = bindMotionSurface(surface, host.adapter)
  expect(() => surface.glass({ amount: 1.2 })).toThrow(RangeError)
  expect(() => surface.glass({ radius: 0 })).toThrow(RangeError)
  expect(() => surface.glass({ tint: '' })).toThrow(TypeError)
  expect(() => surface.glass({ blur: 3 } as never)).toThrow(/Unknown glass option/)
  const glass = surface.glass({ amount: 0.4, radius: 20 })
  expect(() => glass.set(-0.1)).toThrow(RangeError)
  expect(() => glass.animate(Number.NaN)).toThrow(RangeError)
  expect(host.glassSet).not.toHaveBeenCalled()
  glass.set(0.8)
  glass.animate(0.2, { duration: 300 })
  expect(host.glassSet).toHaveBeenCalledWith(0.8)
  expect(host.glassAnimate).toHaveBeenCalledWith(0.2, { duration: 300 })
  expect(glass.snapshot().backend).toBe('css-backdrop-filter')
  release()
  expect(host.releaseGlass).toHaveBeenCalledOnce()
})

it('reports an unsupported glass backend while keeping the surface usable', () => {
  const surface = createMotionSurface(),
    host = backend(false)
  const release = bindMotionSurface(surface, host.adapter)
  expect(surface.supports('glass')).toBe(false)
  const glass = surface.glass({ amount: 0.6 })
  expect(glass.snapshot()).toMatchObject({
    backend: 'none',
    reason: 'unsupported',
    appliedAmount: 0,
  })
  glass.dispose()
  glass.dispose()
  expect(host.releaseGlass).toHaveBeenCalledOnce()
  release()
})

it('releases glass and decorations created in a scoped recipe when the presentation is replaced', () => {
  const surface = createMotionSurface(),
    first = backend(true),
    replacement = backend(true)
  let glass!: MotionGlass, emitter!: MotionDecoration
  const stop = surface.use((motion) => {
    glass = motion.glass({ amount: 0.7 })
    emitter = motion.particles({ rate: 12 })
    motion.confetti({ count: 40 })
  })
  const old = bindMotionSurface(surface, first.adapter)
  const oldGlass = glass,
    oldEmitter = emitter
  const current = bindMotionSurface(surface, replacement.adapter)
  expect(oldGlass.disposed).toBe(true)
  expect(oldEmitter.disposed).toBe(true)
  expect(() => oldGlass.set(0.2)).toThrow(/disposed/)
  expect(first.releaseGlass).toHaveBeenCalledOnce()
  expect(first.releaseParticles).toHaveBeenCalledOnce()
  expect(first.releaseConfetti).toHaveBeenCalledOnce()
  expect(glass.disposed).toBe(false)
  old()
  stop()
  expect(replacement.releaseGlass).toHaveBeenCalledOnce()
  expect(replacement.releaseParticles).toHaveBeenCalledOnce()
  current()
})

it('rejects glass on a surface whose renderer has no glass adapter', () => {
  const surface = createMotionSurface()
  const release = bindMotionSurface(surface, {
    animate: () => ({ finished: Promise.resolve(true), stop() {} }),
    set: () => ({ finished: Promise.resolve(true), stop() {} }),
  })
  expect(() => surface.glass()).toThrow(/Glass is unavailable/)
  release()
})

it('refuses Web glass on a surface whose component writes its own background', () => {
  const create = vi.fn(() => ({}))
  const owner = { glass: create }
  const painted = { style: { backgroundColor: 'rgb(34, 28, 61)', backgroundImage: '' } }
  expect(() => webSurface(owner, painted).glass({})).toThrow(/without backgroundColor/)
  expect(create).not.toHaveBeenCalled()
  const bare = { style: { backgroundColor: '', backgroundImage: '' } }
  webSurface(owner, bare).glass({ amount: 0.5 })
  expect(create).toHaveBeenCalledWith(bare, { amount: 0.5 })
})

it('recreates a scoped gradient when a deactivated presentation comes back', () => {
  const surface = createMotionSurface()
  const created: string[] = [],
    released = vi.fn()
  const adapter: MotionSurfaceAdapter = {
    animate: () => ({ finished: Promise.resolve(true), stop() {} }),
    set: () => ({ finished: Promise.resolve(true), stop() {} }),
    gradient: (options) => {
      created.push(options.type)
      return {
        type: options.type,
        suspended: false,
        animate: () => ({ finished: Promise.resolve(true), stop() {} }),
        set() {},
        stop() {},
        suspend() {},
        resume() {},
        bind: () => ({ dispose() {} }),
        dispose: released,
      }
    },
  }
  const stop = surface.use((motion) => {
    motion.gradient({ type: 'conic', colors: ['#214b80', '#d78eae'] })
  })
  const active = bindMotionSurface(surface, adapter)
  active()
  expect(released).toHaveBeenCalledOnce()
  const reactivated = bindMotionSurface(surface, adapter)
  expect(created).toEqual(['conic', 'conic'])
  stop()
  expect(released).toHaveBeenCalledTimes(2)
  reactivated()
})

it('releases replaced particle handles while continuous emission and bursts stay independent', () => {
  const surface = createMotionSurface(),
    host = backend(true)
  const end = bindMotionSurface(surface, host.adapter)
  const field = surface.particles({ rate: 8 }),
    first = surface.confetti({ count: 10 })
  const second = surface.confetti({ count: 12 })
  expect(first.disposed).toBe(true)
  expect(field.disposed).toBe(false)
  expect(second.disposed).toBe(false)
  first.dispose()
  const finite = surface.particles({ duration: 200 })
  expect(field.disposed).toBe(true)
  expect(second.disposed).toBe(false)
  end()
  expect(finite.disposed).toBe(true)
  expect(host.releaseConfetti).toHaveBeenCalledTimes(2)
  expect(host.releaseParticles).toHaveBeenCalledTimes(2)
})

it('revives the last accepted gradient after a rejected color replacement', () => {
  const create = vi.fn(() => ({
    disposed: false,
    type: 'linear',
    dispose() {
      this.disposed = true
    },
    suspend() {},
    resume() {},
    set() {
      throw new RangeError('Stops must match colors')
    },
    animate() {
      throw new RangeError('Cannot animate a different color count')
    },
  }))
  const target = { isConnected: true } as HTMLElement
  const effects = webSurface({ gradient: create }, target)
  const colors = ['#010101', '#fefefe']
  const paint = effects.gradient({ type: 'linear', colors })
  expect(() => paint.set({ stops: [0] })).toThrow()
  expect(() => paint.animate({ colors: ['#abc'] })).toThrow()
  create.mock.results[0]!.value.dispose()
  reviveDetachedEffects(target)
  expect(create).toHaveBeenLastCalledWith(target, expect.objectContaining({ colors }))
  expect(create.mock.calls.at(-1)).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ stops: [0] })]),
  )
  paint.dispose()
})
