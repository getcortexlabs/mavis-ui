import { expect, it, vi } from 'vitest'
import {
  createMotionSurface,
  bindMotionSurface,
  type MotionSurfaceAdapter,
  type MotionGlass,
  type MotionDecoration,
} from '../packages/core/src/experimental.js'
import { webSurfaceEffects } from '../packages/web/src/surface-effects.js'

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
  const glass = vi.fn(() => ({}))
  const owner = { glass } as unknown as Parameters<typeof webSurfaceEffects>[0]
  const painted = { style: { backgroundColor: 'rgb(34, 28, 61)', backgroundImage: '' } }
  expect(() => webSurfaceEffects(owner, painted as unknown as HTMLElement).glass({})).toThrow(
    /without backgroundColor/,
  )
  expect(glass).not.toHaveBeenCalled()
  const bare = { style: { backgroundColor: '', backgroundImage: '' } } as unknown as HTMLElement
  webSurfaceEffects(owner, bare).glass({ amount: 0.5 })
  expect(glass).toHaveBeenCalledWith(bare, { amount: 0.5 })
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
