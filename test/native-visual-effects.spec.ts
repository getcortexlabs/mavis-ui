import { expect, it, vi } from 'vitest'

const jolt = vi.hoisted(() => {
  const handle = () => {
    const state = { paused: false, suspended: false }
    return Object.defineProperties(
      Object.assign(vi.fn(), {
        pause: vi.fn(() => (state.paused = true)),
        play: vi.fn(() => (state.paused = false)),
        suspend: vi.fn(() => (state.suspended = true)),
        resume: vi.fn(() => (state.suspended = false)),
        dispose: vi.fn(),
      }),
      {
        paused: { get: () => state.paused },
        suspended: { get: () => state.suspended },
      },
    ) as ReturnType<typeof vi.fn> &
      Record<'pause' | 'play' | 'suspend' | 'resume' | 'dispose', ReturnType<typeof vi.fn>> & {
        readonly paused: boolean
        readonly suspended: boolean
      }
  }
  const shimmer = handle()
  const playback = { finished: new Promise<boolean>(() => {}), stop: vi.fn() }
  return { shimmer, playback, conceal: vi.fn(() => playback), reveal: vi.fn(() => playback) }
})
vi.mock('@nativescript/core', () => ({
  isIOS: false,
  isAndroid: true,
  Label: class {},
  Image: class {},
  Device: { sdkVersion: '34' },
  Color: class {},
  unsetValue: undefined,
}))
vi.mock('@rafaelaugusto/jolt', () => ({
  shimmer: () => jolt.shimmer,
  reveal: jolt.reveal,
  conceal: jolt.conceal,
}))
vi.mock('@rafaelaugusto/jolt/blur', () => ({ blur: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shapes', () => ({ shape: vi.fn(), drawBatch: vi.fn() }))
vi.mock('../packages/nativescript/src/native/image-effects.js', () => ({
  loadedMotionImage: vi.fn(),
  nativeImageEffect: vi.fn(),
}))

import { nativeVisualEffects } from '../packages/nativescript/src/native/visual-effects.js'
import {
  bindMotionSurface,
  createMotionSurface,
  resumeMotionSurface,
  suspendMotionSurface,
} from '../packages/core/src/experimental.js'

it('runs loading effects and the circle on Android, pausable and suspended with a cached screen', () => {
  let focused = false
  const target = {
    visibility: 'visible',
    accessibilityHidden: false,
    isUserInteractionEnabled: true,
    android: { hasFocus: () => focused },
  }
  const effects = nativeVisualEffects(target as never, new WeakMap(), new WeakMap(), () => false)
  for (const effect of ['shimmer', 'loader', 'circular'] as const)
    expect(effects.supports(effect)).toBe(true)

  const surface = createMotionSurface({ lifetime: 'retained' })
  bindMotionSurface(surface, {
    ...effects,
    animate: () => jolt.playback,
    set: () => jolt.playback,
  })
  const shimmer = surface.shimmer()
  expect(shimmer.supported).toBe(true)
  ;(shimmer as unknown as { pause(): void }).pause()
  expect(jolt.shimmer.pause).toHaveBeenCalledOnce()
  suspendMotionSurface(surface)
  expect(jolt.shimmer.suspend).toHaveBeenCalledOnce()
  resumeMotionSurface(surface)
  expect(jolt.shimmer.resume).toHaveBeenCalledOnce()
  expect(jolt.shimmer.paused).toBe(true)

  const circle = effects.circular()
  expect(circle.supported).toBe(true)
  focused = true
  expect(() => circle.conceal()).toThrow(/Move focus outside/)
  focused = false
  circle.conceal()
  expect(target).toMatchObject({ accessibilityHidden: true, isUserInteractionEnabled: false })
  circle.reveal()
  expect(target).toMatchObject({ accessibilityHidden: false, isUserInteractionEnabled: true })
  circle.dispose()
})
