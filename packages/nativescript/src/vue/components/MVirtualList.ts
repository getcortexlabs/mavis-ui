import { attachNativeListScrollSource } from '../../native/scroll-motion.js'
import type { VirtualListComponent } from '@getcortexlabs/mavis-core/vue'
import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  registerElement,
  shallowRef,
  useItemTemplates,
  watch,
} from 'nativescript-vue'
import {
  isAndroid,
  isIOS,
  ListView as NativeList,
  Utils,
  type EventData,
  type ItemEventData,
  type View,
} from '@nativescript/core'
import { listChanges, type ListChanges } from '@rafaelaugusto/jolt'
import { useMavisTheme, virtualListProps } from '@getcortexlabs/mavis-core/vue'
import {
  choiceKey,
  componentMotion,
  virtualAlignment,
  virtualKeys,
  virtualRowHeight,
  virtualWindow,
  type ChoiceValue,
  type VirtualAlign,
  type VirtualListHandle,
} from '@getcortexlabs/mavis-core'
import type { SharedEntrySignal } from '@getcortexlabs/mavis-core/experimental'
import { resolveListTarget } from '@rafaelaugusto/jolt/shared-navigation'
import { findSharedTag } from '../shared-tag.js'
import { MText } from './MText.js'
import { measuredChanges } from '../../native/measured-changes.js'
import { mavisListView, type MavisListView } from '../../native/measured-list'

declare const NSIndexPath: { indexPathForRowInSection(row: number, section: number): unknown }

function visibleBounds(target: View | undefined, list: NativeList) {
  if (!target?.isLoaded || target.page !== list.page) return
  const point = target.getLocationInWindow(),
    origin = list.getLocationInWindow()
  if (!point || !origin) return
  const size = target.getActualSize(),
    viewport = list.getActualSize()
  if (
    size.width <= 0 ||
    size.height <= 0 ||
    viewport.width <= 0 ||
    viewport.height <= 0 ||
    point.x + size.width <= origin.x ||
    point.x >= origin.x + viewport.width ||
    point.y + size.height <= origin.y ||
    point.y >= origin.y + viewport.height
  )
    return
  return [point.x, point.y, size.width, size.height]
}

function nextFrame(signal: SharedEntrySignal, remaining: number) {
  return new Promise<void>((resolve) => {
    const finish = () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const frame = requestAnimationFrame(finish)
    const timer = setTimeout(finish, remaining)
    signal.addEventListener('abort', finish, { once: true })
    if (signal.aborted) finish()
  })
}

const scrollPositions: Record<VirtualAlign, number> = { start: 1, center: 2, end: 3 }

// Core owns placement/recycling. Vue owns the contents, with no independent items watcher.
registerElement('MavisVirtualList', mavisListView, { viewFlags: 8 })

const VirtualList = defineComponent({
  name: 'MVirtualList',
  inheritAttrs: false,
  props: virtualListProps,
  setup(props, { attrs, slots, expose }) {
    const { theme } = useMavisTheme()
    const list = shallowRef<MavisListView>()
    let rendered: readonly unknown[] = [...props.items]
    const measured = () => props.rowHeight === 'auto'
    /** The row height a fixed list declares, or what a measured row counts as until it is laid out. */
    const rowSize = () => virtualRowHeight(props.rowHeight, props.estimatedRowHeight)
    // Measured heights follow keys: a key that left the data is forgotten, and an item that
    // changed is measured again.
    let contents = new Map<string, unknown>()
    function trackContents(items: readonly unknown[]) {
      const view = list.value
      const next = new Map<string, unknown>()
      for (const item of items) next.set(choiceKey(key(item)), item)
      if (view)
        for (const id of view.measuredHeights.keys())
          if (!next.has(id) || next.get(id) !== contents.get(id)) view.measuredHeights.delete(id)
      contents = next
    }
    let controller: ListChanges<unknown> | undefined
    let releaseSource: (() => void) | undefined
    function bindSource() {
      releaseSource?.()
      releaseSource = undefined
      if (props.motionScroll && !measured() && list.value?.isLoaded)
        releaseSource = attachNativeListScrollSource(
          props.motionScroll,
          list.value,
          props.rowHeight as number,
          () => rendered.length,
        )
    }
    const clearSource = () => {
      releaseSource?.()
      releaseSource = undefined
    }
    watch(() => [props.motionScroll, props.rowHeight], bindSource, { flush: 'post' })
    watch(
      () => props.items.length,
      () => props.motionScroll?.refresh(),
      { flush: 'post' },
    )
    onBeforeUnmount(clearSource)
    let requested = props.initialIndex
    const key = (item: unknown) => virtualKeys([item], props.itemKey)[0]!
    const templates = useItemTemplates({
      componentName: 'MVirtualList',
      slots: {
        default: ({ item, index }) => {
          const height = measured() ? undefined : props.rowHeight
          return [
            h('GridLayout', { height, bindingContext: item }, [
              h(
                'GridLayout',
                { key: choiceKey(key(item)), height },
                slots.default?.({ item, index, itemKey: key(item) }),
              ),
            ]),
          ]
        },
      },
    })
    function renderItem(data: EventData) {
      const event = data as ItemEventData
      const item = rendered[event.index]
      if (item === undefined) return
      event.view = templates.renderCell(
        { item, index: event.index, even: event.index % 2 === 0, odd: event.index % 2 !== 0 },
        event.view,
      )
    }
    function clear() {
      list.value?.off(NativeList.itemLoadingEvent, renderItem)
      controller?.dispose()
      controller = undefined
    }
    function attach() {
      clear()
      const view = list.value
      if (!view?.isLoaded) return
      controller = listChanges(view, {
        key: (item) => choiceKey(key(item)),
        rowHeight: props.rowHeight,
        ...(measured() && {
          adapter: measuredChanges(view, (items) => {
            rendered = items
            view.items = [...items]
          }),
        }),
        move: componentMotion(theme.value, 'layout'),
        enter: true,
        exit: 'fadeOut',
      })
      if (!props.animated) controller.pause()
      // Jolt subscribed first: recycle notification clears the old key's motion
      // before Vue patches the reused cell with another item.
      view.on(NativeList.itemLoadingEvent, renderItem)
    }
    /** Lands a row at the start, centre or end; a measured row far away is aligned twice. */
    function scrollTo(index: number, align: VirtualAlign) {
      requested = index
      controller?.stop()
      const view = list.value
      if (!view?.isLoaded) return
      if (align === 'start' && !measured()) return view.scrollToIndex(index)
      if (isIOS) {
        const table = view.ios
        const path = NSIndexPath.indexPathForRowInSection(index, 0)
        table.scrollToRowAtIndexPathAtScrollPositionAnimated(path, scrollPositions[align], false)
        if (!measured()) return
        // Rows between here and there were estimates: once laid out, the second pass is exact.
        table.layoutIfNeeded()
        table.scrollToRowAtIndexPathAtScrollPositionAnimated(path, scrollPositions[align], false)
        return
      }
      const native = view.android
      const viewport = native.getHeight() - native.getPaddingTop() - native.getPaddingBottom()
      const top = (height: number) =>
        Math.round(
          align === 'start' ? 0 : align === 'end' ? viewport - height : (viewport - height) / 2,
        )
      native.setSelectionFromTop(index, top(Utils.layout.toDevicePixels(rowSize())))
      if (align === 'start' || !measured()) return
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (list.value !== view || !view.isLoaded) return
          const row = native.getChildAt(index - native.getFirstVisiblePosition())
          if (row) native.setSelectionFromTop(index, top(row.getHeight()))
        }),
      )
    }
    function scrollToIndex(index: number) {
      if (!Number.isInteger(index) || index < 0 || index >= props.items.length)
        throw new RangeError('List index is out of range.')
      if (!measured()) {
        requested = index
        controller?.stop()
        list.value?.scrollToIndex(index)
        return
      }
      scrollTo(index, 'start')
    }
    expose({
      scrollToIndex,
      scrollToKey(target: ChoiceValue, options) {
        const align = virtualAlignment(options)
        const id = choiceKey(target)
        const index = rendered.findIndex((item) => choiceKey(key(item)) === id)
        if (index < 0) return false
        scrollTo(index, align)
        return true
      },
      async realizeKey(context) {
        const view = list.value
        if (!view?.isLoaded || !view.page || context.signal.aborted) return false
        controller?.stop()
        const page = view.page
        const deadline = Date.now() + 1400
        const stableKey = choiceKey(context.key)
        const indexOf = (id: string) => rendered.findIndex((item) => choiceKey(key(item)) === id)
        let requestedIndex = -1
        let previous: { index: number; target: View; bounds: number[] } | undefined
        while (
          !context.signal.aborted &&
          view === list.value &&
          view.isLoaded &&
          Date.now() < deadline &&
          indexOf(stableKey) >= 0
        ) {
          if (isIOS) {
            const index = indexOf(stableKey)
            const row = NSIndexPath.indexPathForRowInSection(index, 0)
            // Core's eachChildView enumerates recycled objects in UITableView's cache.
            // Ask the table for this row and wait for Vue/UIImageSource to finish decoding.
            // Repeated synchronous scroll/layout requests can starve the decoder.
            const cell = view.ios.cellForRowAtIndexPath(row) as { view?: View } | undefined
            const root = cell?.view
            const item = root?.bindingContext
            const target =
              root && item != null && choiceKey(key(item)) === stableKey
                ? findSharedTag(root, context.tag)
                : undefined
            const bounds = visibleBounds(target, view)
            if (target && bounds) {
              if (
                previous?.index === index &&
                previous.target === target &&
                bounds.every((value, i) => Math.abs(value - previous!.bounds[i]!) < 0.5)
              )
                return true
              previous = { index, target, bounds }
            } else {
              previous = undefined
            }
            if (requestedIndex !== index) {
              if (!bounds) view.scrollToIndex(index)
              requestedIndex = index
            }
            await nextFrame(context.signal, Math.max(0, deadline - Date.now()))
            continue
          }
          const target = await resolveListTarget(
            { ...context, key: stableKey, page },
            {
              list: view,
              indexOf,
              viewForKey: () => findSharedTag(view, context.tag),
            },
          ).catch(() => null)
          if (target === null) return false
          if (target) return !context.signal.aborted
          if (typeof requestAnimationFrame === 'function')
            await nextFrame(context.signal, Math.max(0, deadline - Date.now()))
        }
        return false
      },
    } satisfies VirtualListHandle)
    watch(
      () => props.items.map((item) => ({ item, key: key(item) })),
      () => {
        virtualKeys(props.items, props.itemKey)
        const next = [...props.items]
        if (measured()) trackContents(next)
        if (controller && !controller.disposed) {
          if (!measured()) rendered = next
          controller.update(next)
        } else {
          rendered = next
          if (list.value) list.value.items = next
        }
      },
      { flush: 'pre' },
    )
    watch(
      () => props.animated,
      (enabled) => (enabled ? controller?.play() : controller?.pause()),
    )
    watch(
      () => [props.rowHeight, props.estimatedRowHeight, props.height],
      () => {
        const view = list.value
        if (view) {
          view.measuredHeights.clear()
          view.rowKey = measured() ? (item) => choiceKey(key(item)) : undefined
          if (measured()) trackContents(rendered)
        }
        attach()
      },
      { flush: 'post' },
    )
    onBeforeUnmount(clear)
    return () => {
      virtualWindow(props.items.length, rowSize(), props.height, 0, props.overscan)
      virtualKeys(props.items, props.itemKey)
      if (measured() && props.motionScroll)
        throw new TypeError(
          'Scroll-linked motion on iOS and Android follows a fixed-row MVirtualList; measured rows link it on the Web.',
        )
      if (!props.label.trim()) throw new TypeError('Virtual lists require a label.')
      if (!Number.isInteger(props.initialIndex) || props.initialIndex < 0)
        throw new RangeError('initialIndex must be a nonnegative integer.')
      const content = h(
        'MavisVirtualList',
        mergeProps(attrs, {
          id: props.id,
          rowHeight: props.rowHeight,
          ...(measured() && { iosEstimatedRowHeight: props.estimatedRowHeight }),
          height: props.height,
          separatorColor: 'transparent',
          accessibilityLabel: props.label,
          itemTemplates: templates.itemTemplates,
          itemTemplateSelector: () => 'default',
          onLoaded: (event: EventData) => {
            const view = (list.value = event.object as MavisListView)
            if (!isAndroid) view.rowHeight = 'auto'
            view.rowHeight = props.rowHeight
            view.rowKey = measured() ? (item) => choiceKey(key(item)) : undefined
            rendered = [...props.items]
            if (measured()) trackContents(rendered)
            view.on(NativeList.itemLoadingEvent, renderItem)
            view.items = [...rendered]
            attach()
            bindSource()
            void nextTick(() => {
              if (view.isLoaded && rendered.length)
                view.scrollToIndex(Math.min(requested, rendered.length - 1))
            })
          },
          onUnloaded: () => {
            clearSource()
            clear()
            list.value = undefined
          },
        }),
        templates.cellVNodes(),
      )
      // The stable exact-size parent avoids iOS width-mode reloads and keeps the
      // native list alive when the data becomes empty.
      return h('GridLayout', { rows: '*', columns: '*', height: props.height }, [
        content,
        ...(!props.items.length
          ? (slots.empty?.() ?? [h(MText, { text: props.emptyLabel, tone: 'muted' })])
          : []),
      ])
    }
  },
})

export const MVirtualList = VirtualList as unknown as VirtualListComponent
