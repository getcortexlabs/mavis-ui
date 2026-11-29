import { effectScope, nextTick, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import { mavis } from '../packages/core/src/index.js'

const connected = vi.hoisted(() => ({
  setup: undefined as undefined | ((runtime: unknown, target: unknown) => () => void),
}))
vi.mock('../packages/web/src/motion-context.js', () => ({ useMotionContext: () => ({}) }))
vi.mock('../packages/web/src/connected-motion.js', () => ({
  useConnectedMotion: (_: unknown, __: unknown, setup: typeof connected.setup) => {
    connected.setup = setup
  },
}))
vi.mock('@getcortexlabs/mavis-core/vue', () => ({
  useMavisTheme: () => ({ theme: { value: mavis } }),
}))
import { useComponentPaint } from '../packages/web/src/component-motion.js'

function harness() {
  const target = {
    isConnected: true,
    ownerDocument: { defaultView: { getComputedStyle: () => ({ display: 'block' }) } },
  }
  const runtime = {
    animate: vi.fn(() => {
      if (!target.isConnected) throw new Error('Targets must be mounted HTML elements')
      return { stop: vi.fn() }
    }),
    observeGeometry: vi.fn(() => ({ dispose: vi.fn() })),
    release: vi.fn(),
  }
  const opacity = ref(0)
  const scope = effectScope()
  scope.run(() => useComponentPaint(ref(), () => ({ opacity: opacity.value })))
  const dispose = connected.setup!(runtime, target)
  return { target, runtime, opacity, scope, dispose }
}

it('does not animate a painted element removed by the same update', async () => {
  const { target, runtime, opacity, scope, dispose } = harness()
  expect(runtime.animate).toHaveBeenCalledTimes(1)
  opacity.value = 1
  target.isConnected = false
  await nextTick()
  expect(runtime.animate).toHaveBeenCalledTimes(1)
  dispose()
  scope.stop()
})

it('keeps animating value changes while the element is connected', async () => {
  const { runtime, opacity, scope, dispose } = harness()
  opacity.value = 1
  await nextTick()
  expect(runtime.animate).toHaveBeenCalledTimes(2)
  expect(runtime.animate).toHaveBeenLastCalledWith(
    expect.anything(),
    { opacity: 1 },
    expect.anything(),
  )
  dispose()
  scope.stop()
})
