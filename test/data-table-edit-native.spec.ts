vi.mock('@rafaelaugusto/jolt/glass', () => ({ GlassView: class {}, GlassContainer: class {} }))
// The native renderer shares the edit transaction with Web; this checks what it renders and that a
// tap and the return key reach it. Simulators run the orders screen for the real views.
vi.mock('@rafaelaugusto/jolt/sensors', () => ({ sensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/testing', () => ({ replaySensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/blur', () => ({ blur: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shapes', () => ({ shape: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/physics', () => ({ physicsWorld: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/reorder', () => ({ ReorderHandle: class {}, reorder: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shared-navigation', () => ({ sharedNavigation: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shared-layout', () => ({ sharedLayout: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/gestures', () => ({ GestureSurface: class {} }))
vi.mock('@rafaelaugusto/jolt/interaction', () => ({ interaction: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/engine', () => ({ fullEngine: () => {} }))
vi.mock('@nativescript/core', () => ({
  Utils: { dismissKeyboard: vi.fn() },
  isAndroid: true,
  isIOS: false,
  Application: {
    suspended: false,
    systemAppearanceChangedEvent: 'systemAppearanceChanged',
    suspendEvent: 'suspend',
    resumeEvent: 'resume',
    launchEvent: 'launch',
    systemAppearance: () => 'light',
    on() {},
    off() {},
  },
}))
vi.mock('@rafaelaugusto/jolt', () => ({
  listTransferOptions: vi.fn(),
  listTransferScroll: vi.fn(),
  press: () => () => {},
  onKeyboard: () => () => {},
  animate: () => ({ stop() {} }),
  set() {},
  onReducedMotion: () => () => {},
  reducedMotion: () => false,
  drag: () => ({ dragging: false, cancel() {}, pause() {}, play() {}, dispose() {} }),
}))
vi.mock('@rafaelaugusto/jolt/vue', async () => ({
  JoltTransition: (await import('vue')).BaseTransition,
}))
vi.mock('@rafaelaugusto/jolt/bottom-sheet', () => ({
  GestureSurface: class {},
  bottomSheet: () => ({ isOpen: false, open() {}, dismiss() {}, dispose() {} }),
}))
vi.mock('../packages/nativescript/src/vue/native-view.ts', () => ({
  nativeViewOf: (element: unknown) => element,
}))
import { describe, expect, it, vi } from 'vitest'
import { createRenderer, h, nextTick, shallowRef, type Component } from 'vue'
import { node, fire, type TestNode } from './renderer.js'
import type { DataCellResult, DataColumn } from '../packages/core/src/index.js'
import { createMavis, MDataTable } from '../packages/nativescript/src/vue/index.js'

type Order = { id: string; customer: string; price: number }
// The generic table infers its row type from typed templates; these renders pass rows as values.
const Table = MDataTable as unknown as Component
const focused = vi.fn()
// Fields take the keyboard through their native view; these nodes stand in for it.
const renderer = createRenderer<TestNode, TestNode>({
  createElement: (tag) => Object.assign(node(tag), { nativeView: { focus: () => focused(tag) } }),
  createText: (text) => node('#text', text),
  createComment: (text) => node('#comment', text),
  setText: (el, text) => {
    el.text = text
  },
  setElementText: (el, text) => {
    el.text = text
  },
  parentNode: (el) => el.parent,
  nextSibling: (el) => el.parent?.children[el.parent.children.indexOf(el) + 1] ?? null,
  patchProp: (el, key, _previous, next) => {
    el.props[key] = next
  },
  insert(el, parent, anchor) {
    if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1)
    const index = anchor ? parent.children.indexOf(anchor) : -1
    if (index < 0) parent.children.push(el)
    else parent.children.splice(index, 0, el)
    el.parent = parent
  },
  remove(el) {
    if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1)
    el.parent = null
  },
})
const walk = (root: TestNode, test: (node: TestNode) => boolean): TestNode[] => [
  ...(test(root) ? [root] : []),
  ...root.children.flatMap((child) => walk(child, test)),
]
const flush = async () => {
  for (let index = 0; index < 4; index++) await nextTick()
}

describe('native MDataTable cell editing', () => {
  it('opens an editor on a tap, commits on return and drops the caption it replaces', async () => {
    const items = shallowRef<Order[]>([{ id: 'a', customer: 'Ada', price: 12 }])
    const columns: DataColumn<Order>[] = [
      { key: 'customer', label: 'Customer', editor: { type: 'text' } },
      { key: 'price', label: 'Price', editor: { type: 'number', min: 0 } },
    ]
    const commit = vi.fn((): DataCellResult => {
      items.value = [{ ...items.value[0]!, customer: 'Ada L' }]
      return { status: 'saved' }
    })
    const root = node('root')
    const app = renderer
      .createApp({
        render: () =>
          h(Table, {
            label: 'Orders',
            items: items.value,
            columns,
            rowLabel: (order: Order) => `Order ${order.id}`,
            commitCell: commit,
          }),
      })
      .use(createMavis())
    app.mount(root)
    try {
      const triggers = () =>
        walk(root, (n) => n.props.accessibilityRole === 'button' && !!n.props.onTap)
      expect(
        triggers().map((n) => [n.props.accessibilityLabel, n.props.accessibilityHint]),
      ).toEqual([
        ['Ada', 'Edit'],
        ['12', 'Edit'],
      ])
      const captions = () => walk(root, (n) => n.props.text === 'Customer').length
      const before = captions()
      fire(triggers()[0]!, 'onTap')
      await flush()
      const field = walk(root, (n) => n.tag === 'MavisTextField')[0]!
      expect(field.props.text).toBe('Ada')
      expect(field.props.accessibilityLabel).toBe('Customer, Order a')
      expect(focused).toHaveBeenCalledWith('MavisTextField')
      // The table caption gives way to the editor's own label.
      expect(captions()).toBe(before - 1)
      expect(walk(root, (n) => n.props.text === 'Customer, Order a')).toHaveLength(1)
      fire(field, 'onTextChange', { value: 'Ada L' })
      await flush()
      fire(field, 'onReturnPress', { object: { text: 'Ada L', ios: undefined } })
      await flush()
      expect(commit).toHaveBeenCalledOnce()
      expect(walk(root, (n) => n.tag === 'MavisTextField')).toHaveLength(0)
      expect(triggers()[0]!.props.accessibilityLabel).toBe('Ada L')
      expect(
        walk(root, (n) => n.props.accessibilityLiveRegion === 'polite' && n.props.text === 'Saved'),
      ).toHaveLength(1)
    } finally {
      app.unmount()
    }
  })
})
