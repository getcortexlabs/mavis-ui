import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  KeepAlive,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  onMounted,
  ref,
  type App,
} from 'vue'
import { renderToString } from '@vue/server-renderer'
import {
  type ListDetailKey,
  checkListDetailKey,
  listDetailEntrance,
  listDetailLayout,
  listDetailPanes,
} from '../packages/core/src/list-detail.js'
import { mavis } from '../packages/core/src/index.js'
import { renderer, node, find, fire, type TestNode } from './renderer.js'

const native = vi.hoisted(() => ({
  presses: new Set<(event: { cancel: boolean }) => void>(),
  animate: vi.fn(),
  set: vi.fn(),
  reduced: false,
}))
vi.mock('@nativescript/core', () => ({ isAndroid: true, isIOS: false }))
vi.mock('@rafaelaugusto/jolt', () => ({
  animate: (...args: unknown[]) => {
    native.animate(...args)
    return { stop: vi.fn(), finished: Promise.resolve(true) }
  },
  set: native.set,
  reducedMotion: () => native.reduced,
}))
vi.mock('../packages/nativescript/src/native/screen-scroll.ts', () => ({
  MavisScreenScroll: class {},
}))
vi.mock('../packages/nativescript/src/native/sheet.ts', () => ({
  watchBack(handler: (event: { cancel: boolean }) => void) {
    native.presses.add(handler)
    return () => native.presses.delete(handler)
  },
}))
vi.mock('../packages/nativescript/src/native/accessibility-layout.ts', () => ({
  notifyAccessibilityLayout: vi.fn(),
}))
vi.mock('../packages/nativescript/src/vue/components/MButton.ts', () => ({ MButton: 'Button' }))
vi.mock('../packages/nativescript/src/vue/components/layout.ts', async () => {
  const { defineComponent, h } = await import('vue')
  const layout = (tag: string) =>
    defineComponent({
      inheritAttrs: false,
      setup:
        (_, { attrs, slots }) =>
        () =>
          h(tag, attrs, slots.default?.()),
    })
  return { MColumn: layout('MColumn'), MRow: layout('MRow') }
})

import { createMavis, MListDetail as WebListDetail } from '../packages/web/src/index.js'
import { MListDetail as NativeListDetail } from '../packages/nativescript/src/vue/components/MListDetail.js'
import { systemBackKey } from '../packages/nativescript/src/vue/system-back.js'
import { screenCovered } from '../packages/nativescript/src/vue/layers.js'

const apps: App[] = []
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount()
  native.presses.clear()
  native.reduced = false
})
const all = (root: TestNode): TestNode[] => [root, ...root.children.flatMap(all)]

describe('list-detail policy', () => {
  const options = { layout: 'auto', breakpoint: 720, initialLayout: 'stack' } as const
  it('chooses a layout from the container width, keeping the initial one until measured', () => {
    expect(listDetailLayout(options)).toBe('stack')
    expect(listDetailLayout({ ...options, initialLayout: 'split' }, 0)).toBe('split')
    expect(listDetailLayout(options, 719.5)).toBe('stack')
    expect(listDetailLayout(options, 720)).toBe('split')
    expect(listDetailLayout({ ...options, layout: 'stack' }, 2000)).toBe('stack')
    expect(listDetailLayout({ ...options, layout: 'split' }, 10)).toBe('split')
    expect(() => listDetailLayout({ ...options, breakpoint: 0 })).toThrow(RangeError)
    expect(() => listDetailLayout({ ...options, layout: 'wide' as never })).toThrow(TypeError)
  })
  it('keeps keys as identities, never positions, and tells apart 1 and "1"', () => {
    expect(() => checkListDetailKey(null)).not.toThrow()
    expect(() => checkListDetailKey(0)).not.toThrow()
    expect(() => checkListDetailKey('0')).not.toThrow()
    for (const bad of ['', NaN, Infinity, {}, undefined])
      expect(() => checkListDetailKey(bad)).toThrow(TypeError)
  })
  it('shows both panes side by side and one pane in a stack', () => {
    expect(listDetailPanes('split', null)).toEqual({ list: true, detail: true })
    expect(listDetailPanes('stack', null)).toEqual({ list: true, detail: false })
    expect(listDetailPanes('stack', 'a')).toEqual({ list: false, detail: true })
  })
  it('brings the detail from the inline end and the list from the inline start', () => {
    expect(listDetailEntrance(mavis, 'detail', false).keyframes.x[0]).toBe(24)
    expect(listDetailEntrance(mavis, 'list', false).keyframes.x[0]).toBe(-24)
    expect(listDetailEntrance(mavis, 'detail', true).keyframes.x[0]).toBe(-24)
    expect(listDetailEntrance(mavis, 'detail', false).transition.bounce).toBe(0)
  })
})

describe('list-detail SSR', () => {
  async function render(props: Record<string, unknown>) {
    let details = 0
    const Detail = defineComponent({
      setup() {
        details++
        return () => h('h2', 'Detail of the message')
      },
    })
    const app = createSSRApp({
      render: () =>
        h(
          WebListDetail,
          { label: 'Inbox', height: 400, ...props },
          {
            list: ({ row }: { row: (key: string) => object }) =>
              ['a', 'b'].map((key) => h('button', { key, ...row(key) }, key)),
            detail: () => h(Detail),
            empty: () => h('p', 'Pick a message'),
          },
        ),
    })
    app.use(createMavis())
    return { html: await renderToString(app), details: () => details }
  }
  it('renders the initial stack deterministically, with one detail tree and an inert list', async () => {
    const { html, details } = await render({ selected: 'a' })
    expect(details()).toBe(1)
    expect(html).toContain('data-layout="stack"')
    expect(html.match(/Detail of the message/g)).toHaveLength(1)
    expect(html).toMatch(/<section class="m-list-detail-list"[^>]*inert/)
    expect(html).not.toMatch(/<section class="m-list-detail-detail"[^>]*inert/)
    expect(html).toContain('data-mavis-focus-key="a"')
    expect(html).toContain('Back')
  })
  it('renders a split from its initial layout, with the empty slot and no Back', async () => {
    const { html, details } = await render({ initialLayout: 'split' })
    expect(details()).toBe(0)
    expect(html).toContain('data-layout="split"')
    expect(html).toContain('Pick a message')
    expect(html).not.toContain('inert')
    expect(html).not.toContain('Back')
  })
  it('rejects index-like ambiguity: an empty key and an invalid list width', async () => {
    await expect(render({ selected: '' })).rejects.toThrow(TypeError)
    await expect(render({ listWidth: 0 })).rejects.toThrow(RangeError)
  })
})

describe('native list-detail', () => {
  function mount(selected = ref<ListDetailKey | null>(null), shown = ref(true)) {
    const changes: [ListDetailKey | null, string][] = []
    let mounts = 0
    let unmounts = 0
    const claims = new Set<{ owns(): boolean; back(): void }>()
    const covered = ref(false)
    const Detail = defineComponent({
      setup() {
        mounts++
        onMounted(() => {})
        return () => h('Label', { text: 'detail' })
      },
      unmounted() {
        unmounts++
      },
    })
    const root = node('root')
    const app = renderer.createApp({
      render: () =>
        h(KeepAlive, null, [
          shown.value
            ? h(
                NativeListDetail,
                {
                  label: 'Inbox',
                  height: 400,
                  selected: selected.value,
                  'onUpdate:selected': (key: ListDetailKey | null, reason: string) => {
                    changes.push([key, reason])
                    selected.value = key
                  },
                },
                {
                  list: () => h('Label', { text: 'rows' }),
                  detail: () => h(Detail),
                  empty: () => h('Label', { text: 'empty' }),
                },
              )
            : null,
        ]),
    })
    app.provide(systemBackKey, (claimant: { owns(): boolean; back(): void }) => {
      claims.add(claimant)
      return () => claims.delete(claimant)
    })
    app.provide(screenCovered, () => covered.value)
    apps.push(app)
    app.mount(root)
    const grid = find(root, 'GridLayout')
    const size = { width: 0 }
    const view = { getActualSize: () => ({ width: size.width, height: 400 }) }
    const layout = async (width: number) => {
      size.width = width
      fire(grid, 'onLayoutChanged', { object: view })
      await nextTick()
      await nextTick()
    }
    return {
      root,
      grid,
      changes,
      app,
      claims,
      covered,
      selected,
      mounts: () => mounts,
      unmounts: () => unmounts,
      layout,
      load: async () => {
        fire(grid, 'onLoaded', { object: view })
        await nextTick()
      },
      pane: (name: 'List' | 'Detail') =>
        all(root).find((item) => item.props.accessibilityLabel === name)!,
      panes: () =>
        all(root)
          .filter((item) => ['List', 'Detail'].includes(String(item.props.accessibilityLabel)))
          .map((item) => [item.props.accessibilityLabel, item.props.visibility, item.props.col]),
    }
  }
  it('keeps one detail owner while the container goes wide, narrow and wide again', async () => {
    const view = mount(ref<ListDetailKey | null>('m-7'))
    await view.load()
    await view.layout(900)
    expect(view.grid.props.columns).toBe('320,*')
    expect(view.panes()).toEqual([
      ['List', 'visible', 0],
      ['Detail', 'visible', 1],
    ])
    await view.layout(400)
    expect(view.grid.props.columns).toBe('*')
    expect(view.panes()).toEqual([
      ['List', 'hidden', 0],
      ['Detail', 'visible', 0],
    ])
    await view.layout(1000)
    expect(view.mounts()).toBe(1)
    expect(view.unmounts()).toBe(0)
    expect(all(view.root).some((item) => item.props.text === 'Back')).toBe(false)
  })
  it('answers one system back per press while a stack shows a detail, and releases it after', async () => {
    const view = mount(ref<ListDetailKey | null>('m-7'))
    await view.load()
    await view.layout(400)
    expect(view.claims.size).toBe(1)
    expect(native.presses.size).toBe(1)
    const press = { cancel: false }
    for (const handler of native.presses) handler(press)
    for (const claim of view.claims) if (claim.owns()) claim.back()
    expect(press.cancel).toBe(true)
    expect(view.changes).toEqual([[null, 'back']])
    await nextTick()
    expect(view.claims.size).toBe(0)
    expect(native.presses.size).toBe(0)
    expect(view.panes()[0]).toEqual(['List', 'visible', 0])
  })
  it('leaves a press to a sheet or dialog above it, and does not claim back side by side', async () => {
    const view = mount(ref<ListDetailKey | null>('m-7'))
    await view.load()
    await view.layout(400)
    const press = { cancel: true }
    for (const handler of native.presses) handler(press)
    expect(view.changes).toEqual([])
    view.covered.value = true
    const open = { cancel: false }
    for (const handler of native.presses) handler(open)
    expect(open.cancel).toBe(false)
    expect([...view.claims].some((claim) => claim.owns())).toBe(false)
    view.covered.value = false
    await view.layout(900)
    expect(view.claims.size).toBe(0)
  })
  it('lets go of the system back while kept alive and inactive, and on unmount', async () => {
    const shown = ref(true)
    const view = mount(ref<ListDetailKey | null>('m-7'), shown)
    await view.load()
    await view.layout(400)
    expect(view.claims.size).toBe(1)
    shown.value = false
    await nextTick()
    expect(view.claims.size).toBe(0)
    expect(native.presses.size).toBe(0)
    shown.value = true
    await nextTick()
    expect(view.claims.size).toBe(1)
    expect(view.mounts()).toBe(1)
    view.app.unmount()
    apps.splice(apps.indexOf(view.app), 1)
    expect(view.claims.size).toBe(0)
    expect(native.presses.size).toBe(0)
  })
  it('slides the pane a stack turns to in with Jolt, and not under reduced motion', async () => {
    const selected = ref<ListDetailKey | null>(null)
    const view = mount(selected)
    await view.load()
    await view.layout(400)
    const list = view.pane('List')
    const detail = view.pane('Detail')
    const listView = { isLoaded: true, eachChildView() {} }
    const detailView = { isLoaded: true, eachChildView() {} }
    fire(list, 'onLoaded', { object: listView })
    fire(detail, 'onLoaded', { object: detailView })
    selected.value = 'm-2'
    await nextTick()
    await nextTick()
    expect(native.animate).toHaveBeenCalledWith(
      detailView,
      { opacity: [0, 1], x: [24, 0] },
      expect.objectContaining({ type: 'spring', bounce: 0 }),
    )
    native.animate.mockClear()
    native.reduced = true
    selected.value = null
    await nextTick()
    await nextTick()
    expect(native.animate).not.toHaveBeenCalled()
  })
})
