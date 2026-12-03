import { describe, expect, it } from 'vitest'
import { defineComponent, h, markRaw, onBeforeUnmount, onErrorCaptured, reactive, ref } from 'vue'
import {
  createMotionScrollSource,
  createMotionRegion,
  createMotionSurface,
  whenMotionAvailable,
  type MotionLayoutOptions,
  type MotionSurface,
  type MotionViewport,
  type MotionViewportOptions,
} from '@getcortexlabs/mavis-core/experimental'
import {
  MAppBar,
  MBox,
  MColumn,
  MGrid,
  MRow,
  MScreen,
  MStack,
  type NativeNode,
} from '../packages/desktop/src/index'
import { desktopRegion } from '../packages/desktop/src/motion-region'
import { harness } from './desktop-harness'
import { afterglowMotion } from '../examples/catalog/shared/afterglow-motion'

type Call = {
  node: NativeNode
  values: Record<string, number | readonly (number | null)[]>
  transition: Record<string, unknown>
  cancelled: boolean
  paused: boolean
  end(completed?: boolean): void
}

/** Drivers that run until a test ends them, recording every call with its transition. */
function driver(view: ReturnType<typeof harness>) {
  const calls: Call[] = []
  view.host.backend.motion = (node) => ({
    animate(target: string | Call['values'], ...rest: unknown[]) {
      const grouped = typeof target !== 'string'
      const values = grouped ? target : { [target]: rest[0] as number }
      const transition = ((grouped ? rest[0] : rest[1]) ?? {}) as Record<string, unknown>
      let end!: (completed: boolean) => void
      const finished = transition.reducedMotion
        ? Promise.resolve(true)
        : new Promise<boolean>((resolve) => (end = resolve))
      const call: Call = {
        node,
        values,
        transition,
        cancelled: false,
        paused: false,
        end: (completed = true) => end?.(completed),
      }
      calls.push(call)
      return {
        finished,
        cancel() {
          call.cancelled = true
          end?.(false)
        },
        pause() {
          call.paused = true
        },
        play() {
          call.paused = false
        },
        get paused() {
          return call.paused
        },
      }
    },
    configure() {},
    dispose() {},
  })
  return calls
}

const played = (calls: Call[]) => calls.filter((call) => !call.transition.reducedMotion)
/** A call without its node: a failed comparison never prints the whole tree. */
const plain = (call: Call | undefined, nodes: NativeNode[]) =>
  call && {
    index: nodes.indexOf(call.node),
    values: call.values,
    transition: call.transition,
  }

/** A scrolling screen with a column of keyed boxes that enter as they come into the window. */
function entrance(count: number, height: number, options: MotionViewportOptions = {}) {
  const region = markRaw(createMotionRegion())
  const surfaces = Array.from({ length: count }, () => markRaw(createMotionSurface()))
  const control: { current?: MotionViewport } = {}
  const Screen = defineComponent(() => {
    const stop = whenMotionAvailable([region, ...surfaces], () => {
      const entering = region.viewportEnter(surfaces, options)
      control.current = entering
      return () => entering.dispose()
    })
    onBeforeUnmount(stop)
    return () =>
      h(MScreen, { id: 'screen', scroll: true }, () =>
        h(MColumn, { id: 'list', motionRegion: region }, () =>
          surfaces.map((surface, index) =>
            h(MBox, { key: index, id: `row-${index}`, height, motionSurface: surface }),
          ),
        ),
      )
  })
  return { Screen, region, surfaces, control }
}

describe('desktop motion regions', () => {
  it('binds a declared region to MScreen, MColumn, MRow, MBox, MGrid and MStack', async () => {
    const view = harness()
    const regions = Array.from({ length: 6 }, () => markRaw(createMotionRegion()))
    const shown = ref(true)
    await view.mount(() =>
      shown.value
        ? h(MScreen, { motionRegion: regions[0] }, () => [
            h(MColumn, { motionRegion: regions[1] }),
            h(MRow, { motionRegion: regions[2] }),
            h(MBox, { motionRegion: regions[3] }),
            h(MGrid, { motionRegion: regions[4], columns: 2 }),
            h(MStack, { motionRegion: regions[5] }),
          ])
        : null,
    )
    expect(regions.map((region) => region.available)).toEqual(Array(6).fill(true))
    shown.value = false
    await view.settle()
    expect(regions.map((region) => region.available)).toEqual(Array(6).fill(false))
  })

  it('enters the surfaces in view in turn and the one that scrolls in alone at once', async () => {
    const view = harness({ width: 400, height: 600 })
    const calls = driver(view)
    const { Screen, surfaces, control } = entrance(4, 200)
    await view.mount(Screen)
    const rows = surfaces.map((_, index) => view.find(`row-${index}`))
    expect(played(calls).map((call) => [rows.indexOf(call.node), call.transition.delay])).toEqual([
      [0, 0],
      [1, 70],
      [2, 140],
    ])
    expect(calls[0]!.values).toEqual({ opacity: [0, 1], y: [20, 0] })
    expect(calls[0]!.transition).toMatchObject({ type: 'tween', duration: 450 })
    expect(control.current!.execution).toBe('native-layout')
    expect(control.current!.pending).toBe(3)
    for (const call of calls) call.end()
    await view.settle()
    expect(control.current!.completed).toBe(3)

    view.host.backend.scrollTo(view.find('screen'), 0, 200)
    await view.settle()
    expect(
      played(calls)
        .slice(3)
        .map((call) => [rows.indexOf(call.node), call.transition.delay]),
    ).toEqual([[3, 0]])
    calls.at(-1)!.end()
    await view.settle()

    // Once by default: scrolling away and back plays nothing again.
    view.host.backend.scrollTo(view.find('screen'), 0, 0)
    await view.settle()
    view.host.backend.scrollTo(view.find('screen'), 0, 200)
    await view.settle()
    expect(played(calls)).toHaveLength(4)
    expect(control.current!.completed).toBe(4)
  })

  it('enters again on every arrival with once false, and settles what leaves', async () => {
    const view = harness({ width: 400, height: 600 })
    const calls = driver(view)
    const { Screen, control } = entrance(4, 200, { once: false, stagger: 30, threshold: 0.5 })
    await view.mount(Screen)
    const rows = [0, 1, 2, 3].map((index) => view.find(`row-${index}`))
    expect(played(calls).map((call) => call.transition.delay)).toEqual([0, 30, 60])
    const first = played(calls)[0]!
    // The first row leaves the window while it still enters: it settles at its end.
    view.host.backend.scrollTo(view.find('screen'), 0, 250)
    await view.settle()
    expect(first.cancelled).toBe(true)
    expect(calls.map((call) => plain(call, rows))).toContainEqual({
      index: 0,
      values: { opacity: 1, y: 0 },
      transition: expect.objectContaining({ reducedMotion: true }),
    })
    expect(
      played(calls)
        .slice(3)
        .map((call) => [rows.indexOf(call.node), call.transition.delay]),
    ).toEqual([[3, 0]])
    expect(control.current!.pending).toBe(3)
    for (const call of calls) call.end()
    await view.settle()
    view.host.backend.scrollTo(view.find('screen'), 0, 0)
    await view.settle()
    expect(
      played(calls)
        .slice(4)
        .map((call) => rows.indexOf(call.node)),
    ).toEqual([0])
  })

  it('plays nothing under reduced motion or while disabled, and rests at the final pose', async () => {
    const reduced = harness({ width: 400, height: 600 })
    const reducedCalls = driver(reduced)
    reduced.host.setReducedMotion(true)
    const first = entrance(2, 100)
    await reduced.mount(first.Screen)
    expect(reducedCalls).toEqual([])
    expect(first.control.current!.pending).toBe(0)

    const view = harness({ width: 400, height: 600 })
    const calls = driver(view)
    const second = entrance(3, 100)
    await view.mount(second.Screen)
    expect(played(calls)).toHaveLength(3)
    second.control.current!.update({ disabled: true })
    expect(played(calls).every((call) => call.cancelled)).toBe(true)
    expect(calls.slice(3).map((call) => call.values)).toEqual(Array(3).fill({ opacity: 1, y: 0 }))
    expect(second.control.current!.completed).toBe(3)
    second.control.current!.update({ disabled: false })
    await view.settle()
    expect(played(calls)).toHaveLength(3)

    const third = entrance(1, 100, { disabled: true })
    const other = harness({ width: 400, height: 600 })
    const otherCalls = driver(other)
    await other.mount(third.Screen)
    expect(otherCalls).toEqual([])
  })

  it('settles running entrances when the region goes', async () => {
    const view = harness({ width: 400, height: 600 })
    const calls = driver(view)
    const { Screen, region, control } = entrance(2, 100)
    const shown = ref(true)
    await view.mount(() => (shown.value ? h(Screen) : null))
    expect(played(calls)).toHaveLength(2)
    shown.value = false
    await view.settle()
    expect(region.available).toBe(false)
    expect(control.current!.disposed).toBe(true)
    expect(played(calls).every((call) => call.cancelled)).toBe(true)
  })

  it('refuses a surface that is not inside the region', async () => {
    const view = harness()
    driver(view)
    const region = markRaw(createMotionRegion())
    const outside = markRaw(createMotionSurface())
    let error: unknown
    await view.mount(() =>
      h(MScreen, () => [
        h(MColumn, { motionRegion: region }),
        h(MBox, { motionSurface: outside, height: 10 }),
      ]),
    )
    try {
      region.viewportEnter([outside])
    } catch (caught) {
      error = caught
    }
    expect(String(error)).toContain('inside this motion region')
  })
})

/** A column of keyed boxes whose order and members the test changes through its region. */
function keyedList(initial: string[], options: MotionLayoutOptions = {}) {
  const region = markRaw(createMotionRegion())
  const items = ref([...initial])
  const heights = reactive<Record<string, number>>({})
  const presses: string[] = []
  const List = defineComponent({
    setup() {
      return () =>
        h(MScreen, () =>
          h(MColumn, { id: 'list', motionRegion: region }, () =>
            items.value.map((item) =>
              h(MBox, { key: item, id: item, height: heights[item] ?? 40 }, () =>
                h('press', {
                  identifier: `${item}-press`,
                  width: 10,
                  height: 10,
                  onPress: () => presses.push(item),
                }),
              ),
            ),
          ),
        )
    },
  })
  const change = (next: string[], also?: () => void) =>
    region.animateLayout(() => {
      items.value = next
      also?.()
    }, options)
  return { List, region, items, heights, change, presses }
}

describe('desktop layout motion', () => {
  it('glides moved children from where they were and fades new ones in', async () => {
    const view = harness()
    const calls = driver(view)
    const { List, change } = keyedList(['a', 'b', 'c'])
    await view.mount(List)
    const [a, b, c] = ['a', 'b', 'c'].map((id) => view.find(id))
    const playback = change(['c', 'a', 'b', 'd'])
    await view.settle()
    const motion = (node: NativeNode) => played(calls).find((call) => call.node === node)
    expect(motion(c!)!.values).toEqual({ y: [80, 0] })
    expect(motion(a!)!.values).toEqual({ y: [-40, 0] })
    expect(motion(b!)!.values).toEqual({ y: [-40, 0] })
    expect(motion(view.find('d'))!.values).toEqual({ opacity: [0, 1] })
    expect(calls.every((call) => call.transition.type === 'tween')).toBe(true)
    let finished: boolean | undefined
    void playback.finished.then((value) => (finished = value))
    for (const call of played(calls)) call.end()
    await view.settle()
    expect(finished).toBe(true)
  })

  it('starts an interrupted glide from the pose the driver presents', async () => {
    const view = harness()
    const calls = driver(view)
    const { List, change } = keyedList(['a', 'b'])
    await view.mount(List)
    const b = view.find('b')
    change(['b', 'a'])
    await view.settle()
    // Halfway back up: the box shows 20 below its new place, at the top.
    b.native.pose = { x: 0, y: 20, scaleX: 1, scaleY: 1 }
    change(['a', 'b'])
    await view.settle()
    expect(
      played(calls)
        .filter((call) => call.node === b)
        .at(-1)!.values,
    ).toEqual({ y: [-20, 0] })
  })

  it('scales from the previous size with size scale, and keeps edges without it', async () => {
    const view = harness()
    const calls = driver(view)
    const scaled = keyedList(['a', 'b'])
    await view.mount(scaled.List)
    const a = view.find('a')
    scaled.change(['a', 'b'], () => {
      scaled.heights.a = 80
    })
    await view.settle()
    expect(played(calls).find((call) => call.node === a)!.values).toEqual({
      y: [-20, 0],
      scaleY: [0.5, 1],
    })

    const other = harness()
    const otherCalls = driver(other)
    const kept = keyedList(['a', 'b'], { size: false })
    await other.mount(kept.List)
    const flipped = kept.change(['b', 'a'])
    await other.settle()
    expect(played(otherCalls).map((call) => call.values)).toEqual([{ y: [40, 0] }, { y: [-40, 0] }])
    flipped.stop()
    expect(played(otherCalls).every((call) => call.cancelled)).toBe(true)
    expect(otherCalls.slice(-2).map((call) => call.values)).toEqual(
      Array(2).fill({ x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }),
    )
  })

  it('keeps a removed child on screen, inert, while it leaves, then removes it', async () => {
    const view = harness()
    const calls = driver(view)
    const { List, change, presses } = keyedList(['a', 'b', 'c'], { exit: 'fadeOut' })
    await view.mount(List)
    const b = view.find('b')
    const press = view.find('b-press')
    view.host.backend.focus(press)
    change(['a', 'c'])
    await view.settle()
    expect(view.host.nodes.has(b)).toBe(true)
    expect(b.parent).toBe(null)
    expect(view.find('list').children.includes(b)).toBe(false)
    const exit = played(calls).find((call) => call.node === b)!
    expect(exit.values).toEqual({ opacity: 0 })
    expect(press.props.onPress).toBeUndefined()
    expect(presses).toEqual([])
    expect(view.log.focused).toBe(null)
    expect(played(calls).find((call) => call.node === view.find('c'))!.values).toEqual({
      y: [40, 0],
    })
    exit.end()
    await view.settle()
    expect(view.host.nodes.has(b)).toBe(false)
    expect(view.host.nodes.has(press)).toBe(false)
  })

  it('removes children at once under reduced motion and places the rest', async () => {
    const view = harness()
    const calls = driver(view)
    const { List, change } = keyedList(['a', 'b', 'c'], { exit: 'fadeOut' })
    await view.mount(List)
    const b = view.find('b')
    view.host.setReducedMotion(true)
    change(['a', 'c'])
    await view.settle()
    expect(view.host.nodes.has(b)).toBe(false)
    expect(played(calls)).toEqual([])
  })

  it('stops what it moves and lets every leaving child go when the region goes', async () => {
    const view = harness()
    const calls = driver(view)
    const shown = ref(true)
    const { List, change } = keyedList(['a', 'b'], { exit: 'fadeOut' })
    await view.mount(() => (shown.value ? h(List) : null))
    const b = view.find('b')
    const playback = change(['a'])
    await view.settle()
    expect(view.host.nodes.has(b)).toBe(true)
    shown.value = false
    await view.settle()
    expect(await playback.finished).toBe(false)
    expect(view.host.nodes.has(b)).toBe(false)
    expect(played(calls).every((call) => call.cancelled)).toBe(true)
  })
})

describe('desktop region orchestration and fallbacks', () => {
  async function setup() {
    const view = harness()
    const calls = driver(view)
    const region = markRaw(createMotionRegion())
    const surfaces = [0, 1, 2].map(() => markRaw(createMotionSurface()))
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { motionRegion: region }, () =>
          surfaces.map((surface, index) =>
            h(MBox, { key: index, id: `s${index}`, height: 20, motionSurface: surface }),
          ),
        ),
      ),
    )
    const nodes = [0, 1, 2].map((index) => view.find(`s${index}`))
    return { view, calls, region, surfaces, nodes }
  }

  it('hands a sequence to the drivers with the delays its positions give', async () => {
    const { calls, region, surfaces, nodes } = await setup()
    const [a, b, c] = surfaces as [MotionSurface, MotionSurface, MotionSurface]
    region.sequence([
      [a, { opacity: [0, 1] }, { duration: 200 }],
      [b, { opacity: [0, 1] }, { duration: 100, at: '-50' }],
      [c, { x: [10, 0] }, { duration: 100, at: '<' }],
      [a, { y: 4 }, { duration: 100, at: 500 }],
    ])
    expect(calls.map((call) => [nodes.indexOf(call.node), call.transition.delay])).toEqual([
      [0, 0],
      [1, 150],
      [2, 150],
      [0, 500],
    ])
  })

  it('starts a step after one of unknown length when that one arrives', async () => {
    const { view, calls, region, surfaces, nodes } = await setup()
    const [a, b] = surfaces as [MotionSurface, MotionSurface]
    const playback = region.sequence([
      [a, { opacity: [0, 1] }, { type: 'spring' }],
      [b, { x: [30, 0] }, { duration: 100, at: '+20' }],
    ])
    // The waiting view takes its first keyframe at once.
    expect(calls.map((call) => [nodes.indexOf(call.node), call.values])).toEqual([
      [0, { opacity: [0, 1] }],
      [1, { x: 30 }],
    ])
    calls[0]!.end()
    await view.settle()
    expect(plain(calls.at(-1), nodes)).toMatchObject({ index: 1, transition: { delay: 20 } })
    let done: boolean | undefined
    void playback.finished.then((value) => (done = value))
    calls.at(-1)!.end()
    await view.settle()
    expect(done).toBe(true)
  })

  it('pauses and resumes a timeline, and knows its duration when every step does', async () => {
    const { view, calls, region, surfaces } = await setup()
    const [a, b] = surfaces as [MotionSurface, MotionSurface]
    const timeline = region.timeline([
      [a, { opacity: [0, 1] }, { duration: 200 }],
      [b, { opacity: [0, 1] }, { duration: 300, at: '<' }],
    ])
    expect(timeline.duration).toBe(300)
    timeline.pause()
    expect(timeline.paused).toBe(true)
    expect(calls.every((call) => call.paused)).toBe(true)
    timeline.resume()
    expect(calls.some((call) => call.paused)).toBe(false)
    timeline.stop()
    expect(calls.every((call) => call.cancelled)).toBe(true)
    await view.settle()
    expect(await timeline.finished).toBe(false)
  })

  it('moves named states and gives an attached surface the current one', async () => {
    const { calls, region, surfaces, nodes } = await setup()
    const [a, b] = surfaces as [MotionSurface, MotionSurface]
    const states = region.states(
      { card: a, badge: b },
      { rest: { card: { scale: 1 }, badge: { opacity: 0 } }, open: { card: { scale: 1.05 } } },
      { transition: { duration: 120, targets: { badge: { duration: 60 } } } },
    )
    states.to('rest')
    expect(
      calls.map((call) => [nodes.indexOf(call.node), call.values, call.transition.duration]),
    ).toEqual([
      [0, { scale: 1 }, 120],
      [1, { opacity: 0 }, 60],
    ])
    states.to('open')
    expect(states.current).toBe('open')
    expect(calls.at(-1)!.values).toEqual({ scale: 1.05 })
    expect(() => states.to('missing' as never)).toThrow('missing')
  })

  it('rests instead of throwing for what needs a continuous engine', async () => {
    const { view, calls, region, surfaces, nodes } = await setup()
    const [a] = surfaces as [MotionSurface]
    const shared = region.sharedLayout()
    const detach = shared.attach(a, 'card')
    let changed = false
    const flight = shared.transition(() => {
      changed = true
    })
    expect(changed).toBe(true)
    expect(await flight.finished).toEqual({ status: 'unavailable', reason: 'unsupported-target' })
    expect(shared.active).toBe(false)
    detach()

    const keyboard = region.onKeyboard(() => {})
    expect(keyboard.snapshot()).toMatchObject({ visible: false, backend: 'none' })

    const world = await region.physicsWorld([{ id: 'ball', target: a, radius: 10, x: 5, y: 5 }])
    expect(world.paused).toBe(true)
    expect(world.snapshot().bodies).toEqual([
      { id: 'ball', x: 5, y: 5, vx: 0, vy: 0, radius: 10, held: false },
    ])
    world.impulse('ball', { x: 1, y: 0 })

    const scene = region.seekableTimeline([
      { target: a, keyframes: { x: [-20, 30] }, transition: { duration: 400 } },
    ])
    expect(plain(calls.at(-1), nodes)).toMatchObject({ index: 0, values: { x: 30 } })
    scene.progress = 0
    expect(scene.paused).toBe(true)

    const diagnostics = region.diagnostics({ development: true, identity: 'list' })
    expect(diagnostics.snapshot().execution).toBe('lifecycle-only')
    diagnostics.dispose()

    const moves: unknown[] = []
    const reorder = desktopRegion(view.host, nodes[0]!.parent!).reorder!({
      container: {} as never,
      scroll: {} as never,
      items: () => ['a', 'b', 'c'].map((key) => ({ key, target: {} as never })),
      onCommit: (move) => moves.push(move),
    })
    expect(reorder.moveUp('a')).toBe(false)
    expect(reorder.moveDown('a')).toBe(true)
    expect(reorder.moveUp('c')).toBe(true)
    expect(moves).toEqual([
      { key: 'a', beforeKey: 'c', fromIndex: 0, toIndex: 1 },
      { key: 'c', beforeKey: 'b', fromIndex: 2, toIndex: 1 },
    ])
  })
})

describe('desktop continuous values', () => {
  /** The Afterglow card: pointer input, a bound scale and a shared destination, in one region. */
  async function afterglow(
    pointer?: NonNullable<ReturnType<typeof harness>['host']['backend']['pointerSource']>,
  ) {
    const view = harness({ width: 400, height: 600 })
    if (pointer) view.host.backend.pointerSource = pointer
    const calls = driver(view)
    const region = markRaw(createMotionRegion())
    const card = markRaw(createMotionSurface())
    const edition = markRaw(createMotionSurface())
    const errors: unknown[] = []
    const availability: boolean[] = []
    const control: { recipe?: ReturnType<typeof afterglowMotion> } = {}
    const visible = ref(true)
    const Scene = defineComponent(() => {
      onErrorCaptured((error) => {
        errors.push(error)
        return false
      })
      const recipe = afterglowMotion(region, card, edition, (available) =>
        availability.push(available),
      )
      control.recipe = recipe
      onBeforeUnmount(() => recipe.dispose())
      return () =>
        h(MScreen, { id: 'screen' }, () =>
          visible.value
            ? h(MBox, { id: 'region', motionRegion: region }, () => [
                h(MBox, { id: 'card', height: 120, motionSurface: card }),
                h(MBox, { id: 'edition', height: 40, motionSurface: edition }),
              ])
            : null,
        )
    })
    const app = await view.mount(Scene)
    return { view, calls, app, errors, availability, visible, recipe: control.recipe!, card }
  }

  it('maps native pointer positions and releases the subscription at rest and unmount', async () => {
    let send: ((point: { x: number; y: number } | null) => void) | undefined
    const { view, app, recipe } = await afterglow(() => ({
      subscribe(listener) {
        send = listener
        return () => {
          send = undefined
        }
      },
    }))
    expect(recipe.pointer()).toMatchObject({ available: true, active: false })
    send!({ x: 0.5, y: -0.5 })
    expect(recipe.pointer()).toMatchObject({ execution: 'hover', x: 6, y: -4, presence: 1 })
    view.host.setReducedMotion(true)
    expect(send).toBeUndefined()
    expect(recipe.pointer()).toMatchObject({ available: false, active: false, x: 0, y: 0 })
    view.host.setReducedMotion(false)
    expect(send).toBeTypeOf('function')
    app.unmount()
    expect(send).toBeUndefined()
  })

  it('condenses the app bar from its mounted screen and releases the scroll source', async () => {
    const view = harness({ width: 400, height: 200 })
    const source = markRaw(createMotionScrollSource())
    const app = await view.mount(() =>
      h(MScreen, { id: 'feed', scroll: true, motionScroll: source }, () => [
        h(MAppBar, { id: 'bar', title: 'Feed', motionScroll: source, condenseDistance: 50 }),
        h(MBox, { height: 600 }),
      ]),
    )
    expect(source.available).toBe(true)
    const feed = view.find('feed')
    expect(view.find('bar').props.shadow).toBeUndefined()
    view.host.backend.scrollTo(feed, 0, 75)
    await view.settle()
    expect(view.find('bar').props.shadow).toBeDefined()
    view.host.backend.scrollTo(feed, 0, 10)
    await view.settle()
    expect(view.find('bar').props.shadow).toBeUndefined()
    app.unmount()
    expect(source.available).toBe(false)
  })

  it('runs the Afterglow recipe with the pointer at rest', async () => {
    const { view, calls, errors, availability, recipe } = await afterglow()
    await Promise.resolve()
    expect(errors).toEqual([])
    expect(recipe.pointer()).toEqual({
      available: false,
      execution: 'static',
      active: false,
      presence: 0,
      x: 0,
      y: 0,
    })
    expect(availability).toEqual([false])
    const card = view.find('card')
    const placed = calls.filter((call) => call.node === card && call.transition.reducedMotion)
    // The bound values place the card once: scale from the value, and the pointer's rest.
    expect(placed.map((call) => call.values)).toEqual([{ scale: 1.025 }, { x: 0, y: 0, rotate: 0 }])
    let changed = false
    recipe.transition(() => {
      changed = true
    })
    expect(changed).toBe(true)
    expect(played(calls).at(-1)?.values).toEqual({ opacity: [1, 0.82, 1] })
    recipe.stopPointer()
    expect(recipe.pointer()).toBeNull()
    expect(errors).toEqual([])
  })

  it('releases the recipe with the region and on dispose', async () => {
    const { view, errors, visible, recipe, app } = await afterglow()
    visible.value = false
    await view.settle()
    expect(recipe.pointer()).toBeNull()
    visible.value = true
    await view.settle()
    expect(recipe.pointer()).toMatchObject({ available: false, presence: 0 })
    app.unmount()
    expect(errors).toEqual([])
  })

  it('places a bound view whenever a value, mapping or follower changes', async () => {
    const view = harness({ width: 400, height: 600 })
    const calls = driver(view)
    const surface = markRaw(createMotionSurface())
    const control: {
      set?: (value: number) => void
      read?: () => unknown
      animate?: () => { finished: Promise<boolean> }
    } = {}
    await view.mount(
      defineComponent(() => {
        surface.onAvailable(() => {
          const progress = surface.motionValue(0)
          const follower = surface.springValue(progress, { stiffness: 200 })
          const color = progress.to([0, 1], ['#000000', '#ffffff'])
          const binding = surface.bind({
            x: progress.to([0, 1], [0, 100]),
            opacity: follower.add(0.5).clamp(0, 1),
            backgroundColor: color,
          })
          control.set = (value) => progress.set(value)
          control.animate = () => surface.animateValue(progress, [1, 0.2], { duration: 300 })
          control.read = () => ({
            follower: follower.get(),
            velocity: follower.getVelocity(),
            color: color.get(),
          })
          return () => binding.dispose()
        })
        return () => h(MBox, { id: 'box', height: 40, motionSurface: surface })
      }),
    )
    const box = view.find('box')
    const placed = () =>
      calls
        .filter((call) => call.node === box && call.transition.reducedMotion)
        .map((call) => call.values)
    expect(placed()).toEqual([{ x: 0, opacity: 0.5 }])
    control.set!(0.5)
    expect(Object.assign({}, ...placed().slice(1))).toEqual({ x: 50, opacity: 1 })
    expect(control.read!()).toEqual({ follower: 0.5, velocity: 0, color: '#808080' })
    // A value movement lands where it would end, and the binding follows it.
    expect(await control.animate!().finished).toBe(true)
    expect(Object.assign({}, ...placed().slice(3))).toEqual({ x: 20, opacity: 0.7 })
  })
})
