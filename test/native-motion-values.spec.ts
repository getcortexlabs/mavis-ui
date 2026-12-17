import { expect, it, vi } from 'vitest'
vi.mock('@nativescript/core', () => ({ Application: {} }))

const engine = vi.hoisted(() => {
  const mapped = { get: () => 2, dispose: vi.fn() }
  const input = { get: () => 1, dispose: vi.fn(), to: vi.fn(() => mapped) }
  const progress = { get: () => 0.5, dispose: vi.fn() }
  const spring = { stop: vi.fn(), jump: vi.fn() }
  const haptic = vi.fn(() => ({ backend: 'feedback', status: 'requested' }))
  return { input, mapped, progress, spring, haptic, stop: vi.fn() }
})
vi.mock('@rafaelaugusto/jolt', () => ({
  animate: vi.fn(),
  decay: vi.fn(),
  bind: vi.fn(),
  set: vi.fn(),
  drag: vi.fn(),
  pointerFollow: vi.fn(),
  springValue: () => engine.spring,
  haptic: engine.haptic,
  motionValue: () => engine.input,
  playbackProgress: () => engine.progress,
  stop: engine.stop,
}))
vi.mock('@rafaelaugusto/jolt/sensors', () => ({ sensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/testing', () => ({ replaySensor: vi.fn() }))
vi.mock('../packages/nativescript/src/native/scroll-motion.js', () => ({
  nativeScrollMotion: vi.fn(),
}))
vi.mock('../packages/nativescript/src/native/section-scroll.js', () => ({
  nativeSectionScroll: vi.fn(),
}))
vi.mock('../packages/nativescript/src/native/motion-region.js', () => ({
  assertNativeRegion: vi.fn(),
  nativeRegionTarget: vi.fn(),
}))
vi.mock('../packages/nativescript/src/native/visual-effects.js', () => ({
  nativeVisualEffects: () => ({}),
}))

import { nativeContinuousSurface } from '../packages/nativescript/src/native/motion-surface.js'

it('releases a mapped native value without disposing its borrowed input', () => {
  const { adapter } = nativeContinuousSurface({} as never, () => true)
  const input = adapter.motionValue!(1)
  const mapped = adapter.map!(input, [0, 1], [0, 2])
  mapped.dispose()
  expect(engine.mapped.dispose).toHaveBeenCalledOnce()
  expect(engine.input.dispose).not.toHaveBeenCalled()
  input.dispose()
  expect(engine.input.dispose).toHaveBeenCalledOnce()
  expect(engine.stop).not.toHaveBeenCalled()
})

it('releases a native progress derivation without stopping borrowed playback', () => {
  const { adapter } = nativeContinuousSurface({} as never, () => true)
  const playback = { finished: Promise.resolve(true), stop: vi.fn() }
  const progress = adapter.playbackProgress!(playback)
  expect(progress.get()).toBe(0.5)
  progress.dispose()
  expect(engine.progress.dispose).toHaveBeenCalledOnce()
  expect(playback.stop).not.toHaveBeenCalled()
  expect(engine.stop).not.toHaveBeenCalled()
})

it('forwards follower stop/jump and haptic requests to Jolt', () => {
  const target = {}
  const { adapter } = nativeContinuousSurface(target as never, () => true)
  const follower = adapter.springValue!(adapter.motionValue!(0))
  follower.stop!()
  follower.jump!()
  expect(engine.spring.stop).toHaveBeenCalledOnce()
  expect(engine.spring.jump).toHaveBeenCalledOnce()
  expect(adapter.haptic!('medium')).toEqual({ backend: 'native-impact', status: 'requested' })
  expect(engine.haptic).toHaveBeenCalledWith('medium', { view: target })
})

it('passes touch prediction to the native drag only when a surface asks for it', async () => {
  const { drag } = await import('@rafaelaugusto/jolt')
  const gesture = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), dispose: vi.fn() }
  vi.mocked(drag).mockReturnValue(gesture as never)
  const target = { on: vi.fn(), off: vi.fn() }
  const { adapter } = nativeContinuousSurface(target as never, () => true)
  adapter.drag!({ axis: 'x', predict: true }).dispose()
  expect(drag).toHaveBeenLastCalledWith(target, expect.objectContaining({ predict: true }))
  adapter.drag!({ axis: 'x', fromPress: true }).dispose()
  expect(drag).toHaveBeenLastCalledWith(target, expect.not.objectContaining({ predict: true }))
  expect(drag).toHaveBeenLastCalledWith(target, expect.not.objectContaining({ fromPress: true }))
})

it('suppresses a trailing tap without subscribing to pan updates and preserves explicit moves', async () => {
  const { drag } = await import('@rafaelaugusto/jolt')
  const gesture = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), dispose: vi.fn() }
  vi.mocked(drag).mockReturnValue(gesture as never)
  const target = { on: vi.fn(), off: vi.fn() }
  const { adapter, allowsActivation } = nativeContinuousSurface(target as never, () => true)
  const onStart = vi.fn()
  const onCancel = vi.fn()
  const onRelease = vi.fn()
  const control = adapter.drag!({ axis: 'x', onStart, onCancel, onRelease })
  const input = vi.mocked(drag).mock.calls.at(-1)![1]!
  expect(input.onMove).toBeUndefined()
  const contact = target.on.mock.calls[0]![1]
  expect(allowsActivation()).toBe(true)
  for (const end of [input.onCancel, input.onRelease]) {
    input.onStart!({} as never)
    expect(allowsActivation()).toBe(false)
    end!({} as never)
    expect(allowsActivation()).toBe(false)
    contact({ action: 'down' })
    expect(allowsActivation()).toBe(true)
  }
  expect(onStart).toHaveBeenCalledTimes(2)
  expect(onCancel).toHaveBeenCalledOnce()
  expect(onRelease).toHaveBeenCalledOnce()
  control.dispose()
  const onMove = vi.fn()
  const decorated = adapter.drag!({ axis: 'x', onMove })
  expect(vi.mocked(drag).mock.calls.at(-1)![1]!.onMove).toBe(onMove)
  decorated.dispose()
})

it('drags a borrowed native scalar, projects the active snap axis and binds a sibling', async () => {
  const { drag, bind } = await import('@rafaelaugusto/jolt')
  const gesture = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), dispose: vi.fn() }
  vi.mocked(drag).mockReturnValue(gesture as never)
  const target = { on: vi.fn(), off: vi.fn() }
  const { adapter } = nativeContinuousSurface(target as never, () => true)
  const value = adapter.motionValue!(0)
  const controller = adapter.drag!({
    axis: 'x',
    value,
    snap: { x: [-96, 0, 96], y: [3] },
    predict: true,
  })
  expect(drag).toHaveBeenLastCalledWith(
    target,
    expect.objectContaining({
      axis: 'x',
      value: engine.input,
      snap: [-96, 0, 96],
      predict: true,
    }),
  )
  const sibling = {}
  const mapped = adapter.map!(value, [0, 96], [0.35, 1])
  nativeContinuousSurface(sibling as never, () => true).adapter.bind!({ opacity: mapped })
  expect(bind).toHaveBeenLastCalledWith(sibling, { opacity: engine.mapped })
  controller.dispose()
  expect(gesture.dispose).toHaveBeenCalledOnce()
  expect(target.off).toHaveBeenCalledOnce()
})
