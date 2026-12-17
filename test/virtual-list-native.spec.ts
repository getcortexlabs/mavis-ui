import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref, shallowRef } from 'vue'
import { resolveListTarget } from '@rafaelaugusto/jolt/shared-navigation'
import type { VirtualListHandle } from '@getcortexlabs/mavis-core'
import type { ListView, View } from '@nativescript/core'
import { measuredChanges } from '../packages/nativescript/src/native/measured-changes.js'
import { renderer, node, find, fire } from './renderer.js'

const evidence = vi.hoisted(() => ({ ios: false, events: [] as string[], controls: [] as any[] }))
vi.mock('@rafaelaugusto/jolt/shared-navigation', () => ({ resolveListTarget: vi.fn() }))

vi.mock('nativescript-vue', async () => ({
  ...(await import('vue')),
  registerElement() {},
  useItemTemplates: () => ({
    itemTemplates: [{ key: 'default', createView() {} }],
    cellVNodes: () => [],
    renderCell: (context: { item: any }, previous: any) => {
      const item = evidence.ios ? context.item : context.item.item
      evidence.events.push(`render:${item.id}`)
      return Object.assign(previous ?? {}, { key: item.id })
    },
  }),
}))
vi.mock('@nativescript/core', () => ({
  get isAndroid() {
    return !evidence.ios
  },
  get isIOS() {
    return evidence.ios
  },
  ListView: class {
    static itemLoadingEvent = 'itemLoading'
  },
}))
vi.mock('../packages/nativescript/src/vue/components/MText.ts', () => ({ MText: 'Label' }))
vi.mock('@getcortexlabs/mavis-core/vue', async (original) => {
  const { mavis } = await import('../packages/core/src/index.js')
  return { ...(await original<object>()), useMavisTheme: () => ({ theme: { value: mavis } }) }
})
vi.mock('@rafaelaugusto/jolt', () => ({
  listChanges: (view: FakeList, options: { key: (item: unknown) => string }) => {
    const recycling = (event: any) => evidence.events.push(`recycle:${event.view?.key}`)
    view.on('itemLoading', recycling)
    const control = {
      disposed: false,
      update: vi.fn((items: unknown[]) => {
        view.items = items
      }),
      stop: vi.fn(),
      pause: vi.fn(),
      play: vi.fn(),
      dispose: vi.fn(() => {
        control.disposed = true
        view.off('itemLoading', recycling)
      }),
      options,
    }
    evidence.controls.push(control)
    return control
  },
}))
import { MVirtualList } from '../packages/nativescript/src/vue/components/MVirtualList.js'

class FakeList {
  page = {}
  targets: unknown[] = []
  eachChildView(visitor: (view: unknown) => boolean) {
    this.targets.every(visitor)
  }
  getLocationInWindow() {
    return { x: 0, y: 0 }
  }
  getActualSize() {
    return { width: 120, height: 120 }
  }
  isLoaded = true
  rowHeight = 56
  handlers = new Set<(event: any) => void>()
  cells: any[] = []
  data: unknown[] = []
  on(_name: string, callback: (event: any) => void) {
    this.handlers.add(callback)
  }
  off(_name: string, callback: (event: any) => void) {
    this.handlers.delete(callback)
  }
  scrollToIndex = vi.fn()
  set items(items: unknown[]) {
    this.data = items
    items.slice(0, 4).forEach((_item, index) => {
      const event = { index, view: this.cells[index] }
      for (const handler of this.handlers) handler(event)
      this.cells[index] = event.view
    })
  }
  get items() {
    return this.data
  }
}

describe('native list data ownership', () => {
  it.each([1000, 10000, 100000])('validates %i keys only when the data changes', async (count) => {
    const items = shallowRef(Array.from({ length: count }, (_, id) => ({ id })))
    const label = ref('Rows')
    let reads = 0
    const itemKey = (item: unknown) => {
      reads++
      return (item as { id: number }).id
    }
    const app = renderer.createApp({
      render: () =>
        h(MVirtualList, {
          items: items.value,
          itemKey,
          label: label.value,
          rowHeight: 56,
          height: 224,
        }),
    })
    const root = node('root')
    const start = performance.now()
    app.mount(root)
    const view = new FakeList()
    fire(find(root, 'MavisVirtualList'), 'onLoaded', { object: view })
    await nextTick()
    const mounted = performance.now()
    const initial = reads
    for (let i = 0; i < 10; i++) {
      label.value = String(i)
      await nextTick()
    }
    const relabelled = performance.now()
    const unchanged = reads - initial
    reads = 0
    items.value = items.value.slice().reverse()
    await nextTick()
    const updated = performance.now()
    if (process.env.MAVIS_LIST_BENCH)
      console.info(
        'list',
        count,
        initial,
        unchanged,
        reads,
        ...[mounted - start, relabelled - mounted, updated - relabelled].map((n) => n.toFixed(2)),
      )
    expect(view.cells).toHaveLength(4)
    expect(view.cells[0].key).toBe(count - 1)
    app.unmount()
    expect([initial, unchanged, reads]).toEqual([count, 0, count])
  })
  it('tracks in-place key edits and key selector changes', async () => {
    const items = ref([{ id: 1, alt: 2 }])
    const field = ref((item: unknown) => (item as { id: number }).id)
    const root = node('root')
    const app = renderer.createApp({
      render: () =>
        h(MVirtualList, {
          items: items.value,
          itemKey: field.value,
          label: 'Rows',
          rowHeight: 56,
          height: 224,
        }),
    })
    app.mount(root)
    fire(find(root, 'MavisVirtualList'), 'onLoaded', { object: new FakeList() })
    const control = evidence.controls.at(-1)
    items.value[0]!.id = 3
    await nextTick()
    field.value = (item: unknown) => (item as { alt: number }).alt
    await nextTick()
    expect(control.update).toHaveBeenCalledTimes(2)
    app.unmount()
  })
  it('recaptures a reading anchor after an empty render and yields to a touch in progress', () => {
    const restore = vi.fn()
    const target = { nativeViewProtected: {} }
    const listeners = new Map<string, (event: { action: string }) => void>()
    const view = {
      android: {
        getPositionForView: () => 0,
        getFirstVisiblePosition: () => 0,
        getChildAt: () => ({ getTop: () => -7, getBottom: () => 33 }),
        getPaddingTop: () => 0,
        setSelectionFromTop: restore,
      },
      eachChildView: (visit: (child: typeof target) => void) => visit(target),
      on: listeners.set.bind(listeners),
      off: listeners.delete.bind(listeners),
    }
    const adapter = measuredChanges(view as unknown as ListView, () => {})
    const detach = adapter.observeRecycling(() => {})
    vi.stubGlobal('requestAnimationFrame', () => 1)
    try {
      adapter.anchor<string>([])(['a'])
      const interrupted = adapter.anchor<string>(['a'])
      const latest = adapter.anchor<string>(['b', 'a'])
      interrupted(['b', 'a'])
      latest(['c', 'b', 'a'])
      expect(restore.mock.calls).toEqual([[2, -7]])
      listeners.get('touch')!({ action: 'down' })
      adapter.anchor<string>(['a'])(['b', 'a'])
      expect(restore).toHaveBeenCalledTimes(1)
      listeners.get('touch')!({ action: 'up' })
      adapter.anchor<string>(['a'])(['b', 'a'])
      expect(restore).toHaveBeenLastCalledWith(1, -7)
    } finally {
      detach()
      vi.unstubAllGlobals()
    }
    expect(listeners.size).toBe(0)
  })
  it('recycles before Vue changes a cell key and commits each change through Jolt once', async () => {
    evidence.events = []
    evidence.controls = []
    const items = ref(Array.from({ length: 200 }, (_, id) => ({ id })))
    const animated = ref(true)
    const root = node('root')
    const app = renderer.createApp({
      render: () =>
        h(MVirtualList, {
          items: items.value,
          label: 'Rows',
          rowHeight: 56,
          height: 224,
          animated: animated.value,
        }),
    })
    app.mount(root)
    const host = find(root, 'MavisVirtualList')
    expect(host.props).not.toHaveProperty('items')
    const view = new FakeList()
    fire(host, 'onLoaded', { object: view })
    await nextTick()
    const owner = evidence.controls[0]
    expect(view.items).toHaveLength(200)
    evidence.events = []
    items.value = [...items.value].reverse()
    await nextTick()
    expect(owner.update).toHaveBeenCalledTimes(1)
    expect(evidence.events.slice(0, 4)).toEqual([
      'recycle:0',
      'render:199',
      'recycle:1',
      'render:198',
    ])
    animated.value = false
    await nextTick()
    expect(owner.pause).toHaveBeenCalledTimes(1)
    app.unmount()
    expect(owner.dispose).toHaveBeenCalledTimes(1)
    expect(view.handlers.size).toBe(0)
  })
  it('looks up a moved numeric key separately from its string equivalent and stops on abort', async () => {
    const items = ref([{ id: 8 }, { id: '8' }])
    const list = ref<VirtualListHandle>()
    const app = renderer.createApp({
      render: () =>
        h(MVirtualList, {
          ref: list,
          items: items.value,
          label: 'Rows',
          rowHeight: 56,
          height: 56,
        }),
    })
    const root = node('root')
    app.mount(root)
    const view = new FakeList()
    fire(find(root, 'MavisVirtualList'), 'onLoaded', { object: view })
    await nextTick()
    items.value = [...items.value].reverse()
    await nextTick()
    const resolver = vi.mocked(resolveListTarget)
    resolver.mockImplementationOnce(async (context, options) => {
      expect(context.key).toBe('n:8')
      expect(options.indexOf(context.key)).toBe(1)
      expect(options.indexOf('s:8')).toBe(0)
      return {} as View
    })
    const controller = new AbortController()
    const request = { key: 8, tag: 'postcard-eight', signal: controller.signal }
    await expect(list.value!.realizeKey(request)).resolves.toBe(true)
    controller.abort()
    await expect(list.value!.realizeKey(request)).resolves.toBe(false)
    expect(resolver).toHaveBeenCalledTimes(1)
    app.unmount()
  })
  it('realizes a stable terminal cell repeatedly without asking UIKit to scroll again', async () => {
    evidence.ios = true
    vi.stubGlobal('NSIndexPath', { indexPathForRowInSection: (i: number) => i })
    let frames = 0
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
      frames++
      return setTimeout(callback, 0)
    })
    vi.stubGlobal('cancelAnimationFrame', clearTimeout)
    const list = ref<VirtualListHandle>()
    const app = renderer.createApp({
      render: () =>
        h(MVirtualList, {
          ref: list,
          items: [{ id: 'first' }, { id: 'last' }],
          label: 'Rows',
          rowHeight: 56,
          height: 120,
        }),
    })
    const root = node('root')
    try {
      app.mount(root)
      const view = new FakeList()
      const target = {
        page: view.page,
        isLoaded: true,
        sharedTransitionTag: 'postcard-last',
        getLocationInWindow: () => ({ x: 0, y: 56 }),
        getActualSize: () => ({ width: 120, height: 56 }),
      }
      Object.assign(view, {
        ios: {
          cellForRowAtIndexPath: (index: number) =>
            index === 1
              ? {
                  view: {
                    bindingContext: { id: 'last' },
                    eachChildView: (visit: (v: unknown) => void) => visit(target),
                  },
                }
              : undefined,
        },
      })
      fire(find(root, 'MavisVirtualList'), 'onLoaded', { object: view })
      await nextTick()
      view.scrollToIndex.mockClear()
      const request = { key: 'last', tag: 'postcard-last', signal: new AbortController().signal }
      for (let i = 0; i < 3; i++) await expect(list.value!.realizeKey(request)).resolves.toBe(true)
      expect(frames).toBe(3)
      expect(view.scrollToIndex).not.toHaveBeenCalled()
      expect(resolveListTarget).not.toHaveBeenCalled()
    } finally {
      app.unmount()
      evidence.ios = false
      vi.unstubAllGlobals()
    }
  })
})
