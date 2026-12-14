import { expect, it, vi } from 'vitest'
import { createSSRApp } from 'vue'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { bindMotionSurface, createMotionSurface } from '../packages/core/src/experimental.js'
import { webMotionSurface } from '../packages/web/src/motion-surface.js'
import {
  installMotionFeatures,
  isMotionFeatureInstalled,
  prepareMotionRuntime,
  surfaceFeatureMethods,
  type WebMotionFeature,
  type WebSurfaceMotion,
} from '../packages/web/src/motion-features.js'
import { createMavisServices } from '../packages/web/src/services.js'

function bound() {
  const played = { finished: Promise.resolve(true), stop() {} }
  const runtime = {
    animate: vi.fn(() => played),
    set: vi.fn(() => played),
  }
  const target = {} as HTMLElement
  const surface = createMotionSurface()
  const release = bindMotionSurface(
    surface,
    webMotionSurface(runtime as unknown as WebRuntime, target, () => true).adapter,
  )
  return { surface, runtime, target, release }
}

it('takes poses and plays motion as soon as the surface binds, with no feature installed', () => {
  const { surface, runtime, target, release } = bound()
  surface.set({ opacity: 0, y: 12 })
  expect(runtime.set).toHaveBeenCalledExactlyOnceWith(target, { opacity: 0, y: 12 })
  surface.animate({ opacity: 1, y: 0 }, { duration: 200 })
  expect(runtime.animate).toHaveBeenCalledOnce()
  expect(() => surface.drag({ axis: 'x' })).toThrow(
    `This motion calls drag(), which needs the Web motion feature "drag". Import drag from '@getcortexlabs/mavis-web/motion' and pass it to createMavisServices({ motion: [drag] }), or install Mavis with createMavis().`,
  )
  expect(() => surface.motionValue(0)).toThrow(/feature "values"/)
  release()
})

it('keeps core values available and adds progress when values is installed later', () => {
  const methods = surfaceFeatureMethods({} as WebSurfaceMotion)
  const motionValue = vi.fn()
  const playbackProgress = vi.fn()
  const core = { name: 'coreValues', surface: () => ({ motionValue }) }
  installMotionFeatures([core])
  methods.motionValue(12)
  expect(motionValue).toHaveBeenCalledWith(12)
  expect(() => methods.playbackProgress({} as never)).toThrow(/feature "values"/)
  const full = { name: 'values', surface: () => ({ motionValue, playbackProgress }) }
  installMotionFeatures([full, core])
  methods.playbackProgress({} as never)
  expect(playbackProgress).toHaveBeenCalledOnce()
})

it('gives a surface that already bound the features installed after it', () => {
  const { surface, target, release } = bound()
  const control = { dragging: false, pause() {}, resume() {}, cancel() {}, dispose: vi.fn() }
  const create = vi.fn((_motion: WebSurfaceMotion) => ({ drag: vi.fn(() => control) }))
  const values: WebMotionFeature = { name: 'values', surface: () => ({}) }
  installMotionFeatures([{ name: 'drag', requires: [values], surface: create }])
  expect(isMotionFeatureInstalled('values')).toBe(true)
  const first = surface.drag({ axis: 'x' })
  surface.drag({ axis: 'y' })
  expect(create).toHaveBeenCalledOnce()
  expect(create.mock.calls[0]![0]).toMatchObject({ target })
  first.dispose()
  expect(control.dispose).toHaveBeenCalledOnce()
  release()
})

it('installs the application features passed to createMavisServices', () => {
  const haptics: WebMotionFeature = { name: 'haptics', surface: () => ({}) }
  expect(isMotionFeatureInstalled('haptics')).toBe(false)
  const app = createSSRApp({ render: () => null })
  app.use(createMavisServices({ motion: [haptics] }))
  expect(isMotionFeatureInstalled('haptics')).toBe(true)
  installMotionFeatures([haptics])
  expect(isMotionFeatureInstalled('haptics')).toBe(true)
})

it('prepares each shared runtime once when the engine feature is installed', () => {
  const prepare = vi.fn()
  const first = {} as WebRuntime
  const second = {} as WebRuntime
  installMotionFeatures([{ name: 'engine', prepare }])
  expect(prepareMotionRuntime(first)).toBe(first)
  prepareMotionRuntime(first)
  prepareMotionRuntime(second)
  expect(prepare.mock.calls).toEqual([[first], [second]])
})

it('installs an application feature through the lazy catalog without preinstalling the full engine', async () => {
  const { createMavis } = await import('../packages/web/src/lazy.js')
  const feature = { name: 'lazy-test' }
  const app = createSSRApp({ render: () => null })
  const engine = isMotionFeatureInstalled('engine')
  app.use(createMavis({ motion: [feature] }))
  expect(isMotionFeatureInstalled('lazy-test')).toBe(true)
  expect(isMotionFeatureInstalled('engine')).toBe(engine)
  expect(app.component('MButton')).toBeTruthy()
})
