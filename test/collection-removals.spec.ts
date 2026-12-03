import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, inject, nextTick, ref, shallowRef } from 'vue'
import { renderer, node } from './renderer.js'
import { createMavis } from '../packages/web/src/index.js'
import { defineTheme, dragMotion, mavis, removalMotion } from '../packages/core/src/index.js'
import { leavingKeys, useRemovalLayout } from '../packages/core/src/vue/component-motion.js'
import {
  createKanban,
  kanbanRegistryKey,
  type KanbanRegistry,
} from '../packages/core/src/vue/kanban.js'
import {
  bindMotionRegion,
  type MotionLayoutOptions,
  type MotionRegion,
  type MotionRegionAdapter,
} from '../packages/core/src/experimental.js'
import type { KanbanCard } from '../packages/core/src/dashboard.js'

function fakeRegion() {
  const calls: { options: MotionLayoutOptions; handoffs: number }[] = []
  let handoffs = 0
  let finish: (value: boolean) => void = () => {}
  const adapter: MotionRegionAdapter = {
    kind: 'web',
    animateLayout: vi.fn((change: () => void, options: MotionLayoutOptions) => {
      change()
      calls.push({ options, handoffs })
      return {
        finished: new Promise<boolean>((resolve) => (finish = resolve)),
        stop: () => finish(false),
      }
    }),
    handoffFocus: vi.fn(() => void handoffs++),
    viewportEnter: vi.fn(),
    sharedLayout: vi.fn(),
  } as unknown as MotionRegionAdapter
  return { adapter, calls, finish: (value = true) => finish(value) }
}

describe('removal motion recipes', () => {
  it('derive the exit, the budget and the drag springs from the theme motion tokens', () => {
    expect(removalMotion(mavis)).toEqual({
      exit: { opacity: 0, scale: 0.94 },
      maxSnapshotPixels: 3_000_000,
    })
    expect(removalMotion(mavis, 'still').exit).toEqual({ opacity: 0 })
    expect(dragMotion(mavis)).toEqual({
      lift: 1.02,
      lean: { type: 'spring', duration: 315, bounce: 0.2 },
      settle: { type: 'spring', duration: 279, bounce: 0.12 },
    })
    const calm = defineTheme(
      {
        name: 'calm',
        motion: { ...mavis.motion, pressScale: 0.99, releaseDuration: 600, releaseBounce: 0 },
      },
      mavis,
    )
    expect(removalMotion(calm).exit.scale).toBeCloseTo(0.98)
    expect(dragMotion(calm)).toEqual({
      lift: expect.closeTo(1.0067, 3),
      lean: { type: 'spring', duration: 420, bounce: 0 },
      settle: { type: 'spring', duration: 372, bounce: 0 },
    })
  })

  it('lists the leaving keys by their position in the previous render', () => {
    expect(leavingKeys(['a', 'c'], ['a', 'b', 'c', 'd'])).toEqual([1, 3])
    expect(
      leavingKeys(
        [['a', 2]],
        [
          ['a', 0],
          ['b', 1],
        ],
        (key) => (key as unknown[])[0],
      ),
    ).toEqual([1])
  })
})

describe('useRemovalLayout', () => {
  async function mount(options: Parameters<typeof useRemovalLayout>[1] = {}) {
    const keys = ref(['a', 'b', 'c'])
    const host = fakeRegion()
    let release!: () => void
    const app = renderer.createApp(
      defineComponent({
        setup() {
          const region = useRemovalLayout(() => keys.value, options)
          release = bindMotionRegion(region, host.adapter)
          return () => h('div')
        },
      }),
    )
    app.use(createMavis())
    app.mount(node('root'))
    return { keys, host, release, app }
  }

  it('hands focus off first, then plays the shared exit, and ignores equal keys', async () => {
    const { keys, host } = await mount({ focus: true })
    keys.value = ['a', 'b', 'c']
    await nextTick()
    expect(host.calls).toEqual([])
    keys.value = ['a', 'c']
    await nextTick()
    expect(host.adapter.handoffFocus).toHaveBeenCalledWith([1], 3)
    expect(host.calls).toEqual([
      {
        handoffs: 1,
        options: expect.objectContaining({
          exit: { opacity: 0, scale: 0.94 },
          maxSnapshotPixels: 3_000_000,
          size: false,
          enter: false,
          transition: expect.objectContaining({ type: 'spring' }),
        }),
      },
    ])
  })

  it('lets the caller drop the exit or skip a pass, and still hands focus off when off', async () => {
    const decide =
      vi.fn<(next: readonly unknown[], previous: readonly unknown[]) => boolean | null>()
    const enabled = ref(true)
    const { keys, host } = await mount({
      focus: true,
      exit: decide,
      enabled: () => enabled.value,
    })
    decide.mockReturnValueOnce(false)
    keys.value = ['a', 'b']
    await nextTick()
    expect(host.calls.at(-1)!.options.exit).toBe(false)
    decide.mockReturnValueOnce(null)
    keys.value = ['b', 'a']
    await nextTick()
    expect(host.calls).toHaveLength(1)
    enabled.value = false
    keys.value = ['a']
    await nextTick()
    expect(host.calls).toHaveLength(1)
    expect(host.adapter.handoffFocus).toHaveBeenLastCalledWith([0], 2)
  })

  it('places the rest of a still list at once while the removed rows only fade', async () => {
    const { keys, host } = await mount({ kind: 'still' })
    keys.value = ['a']
    await nextTick()
    const { options } = host.calls[0]!
    expect(options.exit).toEqual({ opacity: 0 })
    expect(options.transition).toMatchObject({
      x: { type: 'tween', duration: 0 },
      y: { type: 'tween', duration: 0 },
    })
  })
})

describe('kanban lanes', () => {
  const columns = [
    { id: 'ideas', title: 'Ideas' },
    { id: 'making', title: 'Making' },
    { id: 'done', title: 'Done' },
  ]
  const start: KanbanCard[] = [
    { id: 'a', title: 'A', column: 'ideas' },
    { id: 'b', title: 'B', column: 'ideas' },
    { id: 'c', title: 'C', column: 'making' },
  ]
  function mount(animated = true) {
    const cards = shallowRef(start.map((card) => ({ ...card })))
    const lanes = new Map<MotionRegion, ReturnType<typeof fakeRegion>>()
    let registry!: KanbanRegistry<string>
    const pass = defineComponent({
      inheritAttrs: false,
      setup:
        (_, { slots, attrs }) =>
        () => {
          const region = attrs.motionRegion as MotionRegion | undefined
          if (region && !lanes.has(region)) {
            const host = fakeRegion()
            lanes.set(region, host)
            bindMotionRegion(region, host.adapter)
          }
          return h('div', slots.default?.())
        },
    })
    const Zone = defineComponent({
      inheritAttrs: false,
      setup(_, { slots }) {
        registry = inject(kanbanRegistryKey)! as KanbanRegistry<string>
        return () => h('div', slots.default?.())
      },
    })
    const ui = Object.fromEntries(
      ['Box', 'Column', 'Row', 'Stack', 'Text', 'Button', 'Menu', 'Drag'].map((name) => [
        name,
        pass,
      ]),
    )
    const Kanban = createKanban({ ...ui, Zone } as never, 'web')
    const app = renderer.createApp({
      render: () =>
        h(Kanban as never, {
          label: 'Board',
          columns,
          modelValue: cards.value,
          animated,
          'onUpdate:modelValue': (next: KanbanCard[]) => (cards.value = next),
        }),
    })
    app.use(createMavis())
    app.mount(node('root'))
    const lane = (index: number) => [...lanes.values()][index]!
    return { cards, lane, registry: () => registry }
  }

  it('fades a card out of the board while its lane closes in', async () => {
    const { cards, lane } = mount()
    cards.value = cards.value.filter((card) => card.id !== 'a')
    await nextTick()
    expect(lane(0).calls.map((call) => call.options.exit)).toEqual([{ opacity: 0, scale: 0.94 }])
    expect(lane(1).calls).toEqual([])
  })

  it('glides both lanes for a card that moves between them, without a ghost', async () => {
    const { cards, lane, registry } = mount()
    const restore = vi.fn()
    const open = vi.fn(() => restore)
    registry().unclip.set('making', open)
    cards.value = [cards.value[1]!, cards.value[2]!, { ...cards.value[0]!, column: 'making' }]
    await nextTick()
    expect(lane(0).calls.map((call) => call.options.exit)).toEqual([false])
    expect(lane(1).calls.map((call) => call.options.exit)).toEqual([false])
    expect(open).toHaveBeenCalledTimes(1)
    lane(1).finish()
    await vi.waitFor(() => expect(restore).toHaveBeenCalledTimes(1))
  })

  it('keeps still for recreated data with the same keys, and with animation off', async () => {
    const live = mount()
    live.cards.value = live.cards.value.map((card) => ({ ...card }))
    await nextTick()
    expect([0, 1, 2].flatMap((index) => live.lane(index).calls)).toEqual([])
    const still = mount(false)
    still.cards.value = still.cards.value.slice(1)
    await nextTick()
    expect([0, 1, 2].flatMap((index) => still.lane(index).calls)).toEqual([])
  })
})
