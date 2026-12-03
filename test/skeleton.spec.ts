// Native effect implementations are exercised by device probes, not this fake renderer.
vi.mock('@rafaelaugusto/jolt/sensors', () => ({ sensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/testing', () => ({ replaySensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/blur', () => ({ blur: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shapes', () => ({ shape: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/physics', () => ({ physicsWorld: vi.fn() }))
// Native gesture behavior runs in the device probes; this renderer has no native backend.
vi.mock('@rafaelaugusto/jolt/reorder', () => ({ ReorderHandle: class {}, reorder: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shared-navigation', () => ({ sharedNavigation: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shared-layout', () => ({ sharedLayout: vi.fn() }))
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref, type App } from 'vue'
import { renderer, node, find, fire } from './renderer.js'
import { MSkeleton } from '../packages/nativescript/src/vue/components/MSkeleton.js'

const state = vi.hoisted(() => ({
  reduced: false,
  events: new Map<string, Set<() => void>>(),
  reducedListeners: new Set<() => void>(),
  animate: vi.fn(
    (_view: object, _values: object, _options: { repeat?: number; duration?: number }) => ({
      finished: new Promise<boolean>(() => {}),
      stop: vi.fn(),
      pause: vi.fn(),
      play: vi.fn(),
    }),
  ),
}))
vi.mock('@nativescript/core', () => ({
  Application: {
    suspended: false,
    suspendEvent: 'suspend',
    resumeEvent: 'resume',
    on(name: string, fn: () => void) {
      if (!state.events.has(name)) state.events.set(name, new Set())
      state.events.get(name)!.add(fn)
    },
    off(name: string, fn: () => void) {
      state.events.get(name)?.delete(fn)
    },
  },
}))
vi.mock('@rafaelaugusto/jolt', () => ({
  animate: state.animate,
  motionScope() {
    const cleanups: (() => void)[] = []
    return {
      use: (setup: () => () => void) => cleanups.push(setup()),
      add: <T>(handle: T) => handle,
      dispose: () => cleanups.splice(0).forEach((cleanup) => cleanup()),
    }
  },
  reducedMotion: () => state.reduced,
  onReducedMotion(fn: () => void) {
    state.reducedListeners.add(fn)
    return () => state.reducedListeners.delete(fn)
  },
}))
let app: App | undefined
afterEach(() => {
  app?.unmount()
  app = undefined
  state.events.clear()
  state.reducedListeners.clear()
  state.reduced = false
})
function mount(animated = ref(true)) {
  const root = node('root')
  app = renderer.createApp({
    render: () =>
      h(
        MSkeleton,
        { animated: animated.value, width: 48, height: 48, radius: 'full' },
        { default: () => h('Button', 'Must not mount') },
      ),
  })
  app.mount(root)
  return find(root, 'MavisBox')
}
function event(name: string) {
  for (const fn of state.events.get(name) ?? []) fn()
}
function reduce(value: boolean) {
  state.reduced = value
  for (const fn of state.reducedListeners) fn()
}

function loops() {
  return state.animate.mock.calls.flatMap(([, , options], index) =>
    options.repeat === Infinity ? [state.animate.mock.results[index]!.value!] : [],
  )
}

describe('Skeleton native lifecycle', () => {
  it('fills the available column width without a percentage that includes native parent padding', () => {
    const root = node('root')
    app = renderer.createApp({ render: () => h(MSkeleton, { animated: false }) })
    app.mount(root)
    const style = find(root, 'MavisBox').props.style
    expect(style).toMatchObject({ alignSelf: 'stretch', height: 16 })
    expect(style).not.toHaveProperty('width')
  })
  it('releases the loop on unload and starts a fresh one only after a new load', async () => {
    const el = mount()
    expect(loops()).toHaveLength(0)
    fire(el, 'onLoaded', { object: {} })
    await nextTick()
    expect(loops()).toHaveLength(1)
    fire(el, 'onUnloaded')
    await nextTick()
    expect(loops()[0]!.stop).toHaveBeenCalled()
    expect(state.reducedListeners.size).toBe(0)
    expect([...state.events.values()].every((set) => set.size === 0)).toBe(true)
    event('resume')
    reduce(false)
    await nextTick()
    expect(loops()).toHaveLength(1)
    fire(el, 'onLoaded', { object: {} })
    await nextTick()
    expect(loops()).toHaveLength(2)
    app!.unmount()
    app = undefined
    expect(loops()[1]!.stop).toHaveBeenCalled()
    expect(state.reducedListeners.size).toBe(0)
    expect([...state.events.values()].every((set) => set.size === 0)).toBe(true)
  })
  it('is a decorative empty shape with explicit dimensions and no content', async () => {
    const el = mount(ref(false))
    expect(el.children).toHaveLength(0)
    expect(el.props).toMatchObject({
      accessible: false,
      accessibilityHidden: true,
      isUserInteractionEnabled: false,
    })
    expect(el.props.style).toMatchObject({
      width: 48,
      height: 48,
      borderRadius: 999,
      alignSelf: 'flex-start',
    })
    fire(el, 'onLoaded', { object: {} })
    await nextTick()
    expect(loops()).toHaveLength(0)
    expect(state.animate).toHaveBeenLastCalledWith(
      expect.anything(),
      { opacity: 1 },
      { duration: 0 },
    )
  })
  it('holds the same playback in the background and restores full opacity when disabled', async () => {
    const animated = ref(true)
    const el = mount(animated)
    const view = {}
    fire(el, 'onLoaded', { object: view })
    await nextTick()
    expect(loops()).toHaveLength(1)
    const [pulse] = loops()
    event('suspend')
    await nextTick()
    expect(pulse!.pause).toHaveBeenCalledOnce()
    event('resume')
    await nextTick()
    expect(pulse!.play).toHaveBeenCalledOnce()
    expect(pulse!.stop).not.toHaveBeenCalled()
    expect(loops()).toHaveLength(1)
    animated.value = false
    await nextTick()
    expect(pulse!.stop).toHaveBeenCalled()
    expect(state.animate).toHaveBeenLastCalledWith(view, { opacity: 1 }, { duration: 0 })
  })
  it('rests on initial and live reduced motion and starts again when permitted', async () => {
    state.reduced = true
    const el = mount()
    const view = {}
    fire(el, 'onLoaded', { object: view })
    await nextTick()
    expect(loops()).toHaveLength(0)
    expect(state.animate).toHaveBeenLastCalledWith(view, { opacity: 1 }, { duration: 0 })
    reduce(false)
    await nextTick()
    expect(loops()).toHaveLength(1)
    expect(state.animate).toHaveBeenLastCalledWith(
      view,
      { opacity: [1, 0.45, 1] },
      expect.objectContaining({ repeat: Infinity }),
    )
    reduce(true)
    await nextTick()
    expect(loops()[0]!.stop).toHaveBeenCalled()
    expect(state.animate).toHaveBeenLastCalledWith(view, { opacity: 1 }, { duration: 0 })
  })
})
