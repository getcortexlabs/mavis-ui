import { useScrollMotion } from '../scroll-motion.js'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useMotionContext } from '../motion-context.js'
import { useConnectedMotion } from '../connected-motion.js'
import type { ListChanges, WebReorder, WebReorderOptions } from '@rafaelaugusto/jolt/web'
import type { VirtualListComponent } from '@getcortexlabs/mavis-core/vue'
import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  mergeProps,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  onUpdated,
  type PropType,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { virtualListProps } from '@getcortexlabs/mavis-core/vue'
import {
  choiceKey,
  componentMotion,
  fixedAlignment,
  virtualAlignment,
  virtualAnchor,
  virtualItemKey,
  virtualKeys,
  virtualRowHeight,
  VirtualRows,
  virtualWindow,
  type ChoiceValue,
  type VirtualAlign,
  type VirtualListHandle,
} from '@getcortexlabs/mavis-core'
import { MText } from './MText.js'
import { listDriver, loadChanges, loadReorder } from '../list-drivers.js'

export type WebVirtualReorderOptions = Pick<
  WebReorderOptions<ChoiceValue>,
  'onCommit' | 'onStart' | 'onCancel' | 'handle' | 'longPress' | 'edge' | 'accessibility'
>

export interface WebVirtualListHandle extends VirtualListHandle {
  moveUp(key: ChoiceValue): boolean
  moveDown(key: ChoiceValue): boolean
  cancelReorder(): void
}

/** How long after the last scroll event the user counts as no longer scrolling. */
const scrollRest = 150
/** Alignment passes a far row gets while the rows around it are measured. */
const alignPasses = 8

const VirtualList = defineComponent({
  name: 'MVirtualList',
  inheritAttrs: false,
  props: { ...virtualListProps, reorder: Object as PropType<WebVirtualReorderOptions> },
  setup(props, { attrs, slots, expose }) {
    const instance = getCurrentInstance()!
    const { theme } = useMavisTheme()
    const rendered = shallowRef<readonly unknown[]>([...props.items])
    const keys = computed(() => virtualKeys(rendered.value, props.itemKey))
    const ids = computed(() => keys.value.map(choiceKey))
    const root = ref<HTMLElement>()
    useScrollMotion(
      root,
      () => props.motionScroll,
      () => !!props.motionScroll,
    )
    let order: WebReorder<ChoiceValue> | undefined
    const retained = ref<ChoiceValue>()
    // Reorder and focus share one index. Ordinary scrolling does not allocate it.
    const positions = computed(() => {
      const result = new Map<string, number>()
      ids.value.forEach((id, index) => result.set(id, index))
      return result
    })
    const indexOf = (key: ChoiceValue) => positions.value.get(choiceKey(key)) ?? -1
    const retainedIndex = computed(() =>
      retained.value === undefined ? -1 : indexOf(retained.value),
    )
    let controller: ListChanges<unknown> | undefined
    let notifyRecycling: ((target: HTMLElement) => void) | undefined
    const rowElements = new Map<string, HTMLElement>()
    // Measured rows keep their heights by key; fixed rows keep the arithmetic and costs they had.
    const createModel = () => {
      if (props.rowHeight !== 'auto') return
      const rows = new VirtualRows(virtualRowHeight('auto', props.estimatedRowHeight))
      rows.setKeys(ids.value, rendered.value)
      return rows
    }
    let model = createModel()
    const geometry = ref(0)
    const fixedHeight = () => props.rowHeight as number
    const offset = ref(model ? model.top(props.initialIndex) : props.initialIndex * fixedHeight())
    const focusedKey = ref<string>()
    // Resolve a pinned editor when its key or the data changes, never per scroll event.
    const focusedIndex = computed(() => {
      const key = focusedKey.value
      if (key === undefined) return -1
      return positions.value.get(key) ?? -1
    })
    const fixedWindow = () =>
      virtualWindow(
        rendered.value.length,
        fixedHeight(),
        props.height,
        offset.value,
        props.overscan,
      )
    // Track each scroll offset for anchors. Only invalidate the Vue slots when the
    // realized range or row geometry changes, including an in-place measurement.
    type WindowRange = { start: number; end: number; totalHeight: number; revision: number }
    const window = computed<WindowRange>((previous) => {
      const revision = geometry.value
      const { start, end, totalHeight } = model
        ? model.range(props.height, offset.value - model.shift, props.overscan)
        : fixedWindow()
      if (
        previous &&
        previous.start === start &&
        previous.end === end &&
        previous.totalHeight === totalHeight &&
        previous.revision === revision
      )
        return previous
      return { start, end, totalHeight, revision }
    })
    function syncOffset() {
      if (!model) offset.value = fixedWindow().scrollTop
      if (root.value) root.value.scrollTop = offset.value
    }

    let written: number | undefined
    let scrolling = false
    let held = false
    let active = false
    let rest: ReturnType<typeof setTimeout> | undefined
    let frame: number | undefined
    let width: number | undefined
    let observer: ResizeObserver | undefined
    let pending: { key: string; align: VirtualAlign; passes: number } | undefined
    const fresh = new Set<HTMLElement>()
    const waiting = new Set<HTMLElement>()
    const elementKeys = new WeakMap<Element, string>()
    const logical = () => offset.value - (model?.shift ?? 0)

    /** Renders for a scroll position, then moves the native scroll there. */
    function show(top: number) {
      offset.value = top
      geometry.value++
      instance.update()
      const list = root.value
      if (list && Math.abs(list.scrollTop - top) >= 0.5) {
        list.scrollTop = top
        // Some WebKit hosts truncate fractional scrollTop even when row edges are fractional.
        // Keep the closest available position so the preceding row does not peek over the edge.
        if (Math.abs(list.scrollTop - top) > 0.5) list.scrollTop = Math.round(top)
        written = list.scrollTop
      }
    }
    /** Rows drawn off their logical place leave a gap or hide a row only at the ends. */
    function gapShown() {
      if (!model?.shift) return false
      const { shift } = model
      return (
        (shift > 0 ? offset.value < shift : offset.value <= 0.5) ||
        offset.value + props.height > model.totalHeight + shift + 0.5
      )
    }
    function fold() {
      if (!model?.shift) return
      const target = model.clamp(offset.value - model.shift, props.height)
      model.shift = 0
      show(target)
    }
    /** Puts the content at a logical offset without fighting a user who is scrolling. */
    function place(target: number) {
      if (!model) return
      if (scrolling || held) {
        model.shift = offset.value - target
        if (gapShown()) return fold()
        geometry.value++
        instance.update()
      } else {
        model.shift = 0
        show(target)
      }
    }
    function settle() {
      rest = undefined
      scrolling = false
      if (!held) fold()
    }
    function scrolled() {
      scrolling = true
      if (rest !== undefined) clearTimeout(rest)
      rest = setTimeout(settle, scrollRest)
    }
    const release = () => {
      held = false
      scrolled()
    }
    /**
     * A row brought into view by key is realized at its estimate, then aligned again as the rows
     * around it are measured, until the user scrolls.
     */
    function align(): boolean {
      if (!model || !pending) return false
      const index = model.indexOf(pending.key)
      if (index < 0) {
        pending = undefined
        return false
      }
      const target = model.align(index, pending.align, props.height)
      if (Math.abs(target - logical()) < 0.5) return true
      if (--pending.passes < 0) {
        pending = undefined
        return false
      }
      place(target)
      return true
    }
    function heightOf(element: HTMLElement) {
      const value = Number.parseFloat(
        element.ownerDocument.defaultView!.getComputedStyle(element).height,
      )
      return Number.isFinite(value) ? value : element.offsetHeight
    }
    /** Applies heights, then keeps the rows that were on screen where they were. */
    function apply(heights: Iterable<readonly [string, number]>) {
      if (!model || !active || !root.value?.isConnected) return false
      const anchor = model.anchor(logical(), props.height)
      let changed = false
      for (const [key, height] of heights) changed = model.measure(key, height) || changed
      if (!changed) return align()
      geometry.value++
      if (!align()) place(model.restore(anchor, ids.value, props.height))
      return true
    }
    /** Rows mounted by a render are measured before the browser paints them. */
    function measureFresh() {
      if (!model || !active) return
      for (let pass = 0; pass < alignPasses && fresh.size; pass++) {
        const rows = [...fresh].filter((element) => element.isConnected)
        fresh.clear()
        for (const element of rows) waiting.add(element)
        apply(
          rows.flatMap((element) => {
            const key = elementKeys.get(element)
            return key === undefined ? [] : [[key, heightOf(element)] as const]
          }),
        )
      }
      observeLater()
    }
    // A row is observed only after its first measurement: new rows stay out of the observer's
    // delivery loop, and their first notification repeats a height that is already known.
    function observeLater() {
      if (frame !== undefined || !waiting.size || !root.value) return
      frame = root.value.ownerDocument.defaultView!.requestAnimationFrame(() => {
        frame = undefined
        for (const element of waiting)
          if (element.isConnected && elementKeys.has(element)) observer?.observe(element)
        waiting.clear()
      })
    }
    function remeasureAll() {
      if (!model) return
      const anchor = model.anchor(logical(), props.height)
      model.invalidate()
      for (const [key, element] of rowElements)
        if (element.isConnected) model.measure(key, heightOf(element))
      geometry.value++
      if (!align()) place(model.restore(anchor, ids.value, props.height))
    }
    function connect() {
      const list = root.value
      if (!model || observer || !list || typeof ResizeObserver === 'undefined') return
      active = true
      observer = new ResizeObserver((entries) => {
        if (!model || !active || !list.isConnected) return
        const heights: (readonly [string, number])[] = []
        let resized = false
        for (const entry of entries) {
          if (entry.target === list) {
            const next = entry.contentRect.width
            if (width !== undefined && Math.abs(next - width) > 0.5) resized = true
            width = next
            continue
          }
          const key = elementKeys.get(entry.target)
          if (key === undefined || !entry.target.isConnected) continue
          heights.push([
            key,
            entry.borderBoxSize?.[0]?.blockSize ?? (entry.target as HTMLElement).offsetHeight,
          ])
        }
        if (resized) remeasureAll()
        else apply(heights)
        measureFresh()
      })
      observer.observe(list)
      for (const element of rowElements.values()) fresh.add(element)
      measureFresh()
    }
    function disconnect() {
      active = false
      observer?.disconnect()
      observer = undefined
      if (frame !== undefined) root.value?.ownerDocument.defaultView?.cancelAnimationFrame(frame)
      frame = undefined
      if (rest !== undefined) clearTimeout(rest)
      rest = undefined
      scrolling = held = false
      pending = undefined
      width = undefined
      fresh.clear()
      waiting.clear()
      if (model?.shift) {
        offset.value = model.clamp(offset.value - model.shift, props.height)
        model.shift = 0
        geometry.value++
      }
    }
    onMounted(() => {
      if (!model) return syncOffset()
      if (props.initialIndex > 0) {
        const key = model.keyAt(Math.min(props.initialIndex, model.count - 1))
        if (key !== undefined) pending = { key, align: 'start', passes: alignPasses }
      }
      if (root.value) root.value.scrollTop = offset.value
      connect()
    })
    onUpdated(measureFresh)
    // A detached element loses its scroll position: a list kept alive puts it back.
    onActivated(() => {
      if (!model) return syncOffset()
      show(offset.value)
      connect()
    })
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)

    function commit(items: readonly unknown[]) {
      const next = virtualKeys(items, props.itemKey)
      if (model) {
        const previous = ids.value
        const anchor = model.anchor(logical(), props.height)
        model.setKeys(next.map(choiceKey), items, (key) => rowElements.has(key))
        rendered.value = [...items]
        if (!align()) place(model.restore(anchor, previous, props.height))
        measureFresh()
        return
      }
      const anchored = virtualAnchor(keys.value, next, fixedHeight(), props.height, offset.value)
      // Reconcile the window and its anchor together. A shorter spacer can make
      // the browser clamp scrollTop and dispatch scroll before Jolt's deferred
      // layout pass; that event would cancel the pending anchor restoration.
      rendered.value = [...items]
      offset.value = anchored
      instance.update()
      syncOffset()
    }
    // Keep the anchor and edit pipeline synchronous while a driver is in flight.
    const changes = shallowRef(listDriver('listChanges'))
    const ordering = shallowRef(listDriver('reorder'))
    onMounted(() => {
      watch(
        () => props.animated,
        (enabled) => {
          if (enabled && !changes.value)
            void loadChanges().then(
              (fn) => {
                changes.value = fn
              },
              () => {},
            )
        },
        { immediate: true },
      )
      watch(
        () => props.reorder,
        (options) => {
          if (options && !ordering.value)
            void loadReorder().then(
              (fn) => {
                ordering.value = fn
              },
              (error) => {
                root.value?.ownerDocument.defaultView?.reportError(error)
              },
            )
        },
        { immediate: true },
      )
    })
    const changesRoot = computed(() => (changes.value && props.animated ? root.value : undefined))
    useConnectedMotion(changesRoot, useMotionContext(), (runtime, target) => {
      const listChanges = changes.value
      if (!listChanges) return () => {}
      const owned = listChanges(runtime, target, {
        key: (item) => choiceKey(virtualItemKey(item, props.itemKey)),
        move: componentMotion(theme.value, 'layout'),
        enter: true,
        exit: 'fadeOut',
        adapter: {
          virtualized: true,
          items: () => rendered.value,
          render: commit,
          rows: () => [...rowElements].map(([key, target]) => ({ key, target })),
          anchor: (previous) => {
            if (model) {
              const anchor = model.anchor(logical(), props.height)
              return () => {
                if (model && !align()) place(model.restore(anchor, previous, props.height))
              }
            }
            const before = offset.value
            return (next) => {
              offset.value = virtualAnchor(previous, next, fixedHeight(), props.height, before)
              instance.update()
              syncOffset()
            }
          },
          observeRecycling: (notify) => {
            notifyRecycling = notify
            return () => {
              notifyRecycling = undefined
            }
          },
        },
      })
      controller = owned
      return () => {
        owned.dispose()
        if (controller === owned) controller = undefined
      }
    })
    const reorderRoot = computed(() => (props.reorder && ordering.value ? root.value : undefined))
    useConnectedMotion(reorderRoot, useMotionContext(), (runtime, target) => {
      const stop = watch(
        () => props.reorder,
        (options, _, cleanup) => {
          if (!options) return
          const reorder = ordering.value!
          const owned = reorder<ChoiceValue>(runtime, target, {
            ...options,
            items: () => {
              const rows = target.querySelector(':scope > [role="list"]')?.children ?? []
              return Array.from(rows, (row) => ({
                key: keys.value[Number(row.getAttribute('aria-posinset')) - 1]!,
                target: row as HTMLElement,
              }))
            },
            virtual: {
              keys: () => keys.value,
              offsetAt: (index) => (model ? model.top(index) + model.shift : index * fixedHeight()),
              indexAt: (offset) =>
                model
                  ? model.indexAt(offset - model.shift)
                  : Math.max(
                      0,
                      Math.min(keys.value.length - 1, Math.floor(offset / fixedHeight())),
                    ),
              retain(key) {
                retained.value = key
                return () => {
                  retained.value = undefined
                }
              },
            },
          })
          order = owned
          cleanup(() => {
            owned.dispose()
            order = undefined
          })
        },
        { immediate: true, flush: 'post' },
      )
      return stop
    })
    onUpdated(() => order?.refresh())
    watch(
      () => virtualKeys(props.items, props.itemKey),
      (next) => {
        order?.cancel()
        if (focusedKey.value && !next.some((key) => choiceKey(key) === focusedKey.value)) {
          if (root.value?.contains(document.activeElement))
            root.value.focus({ preventScroll: true })
          focusedKey.value = undefined
        }
        if (controller && !controller.disposed) controller.update([...props.items])
        else commit(props.items)
      },
      { flush: 'pre' },
    )
    watch(
      () => [props.rowHeight, props.estimatedRowHeight, props.height] as const,
      ([rowHeight, estimate], [previousHeight, previousEstimate]) => {
        order?.cancel()
        controller?.stop()
        const rebuilt =
          (rowHeight === 'auto') !== (previousHeight === 'auto') ||
          (rowHeight === 'auto' && estimate !== previousEstimate)
        if (!rebuilt) {
          if (!model) return void nextTick(syncOffset)
          return void nextTick(() => model && place(model.clamp(logical(), props.height)))
        }
        // Switching between fixed and measured rows keeps the first row in view.
        const first = model
          ? model.indexAt(logical())
          : Math.floor(offset.value / (previousHeight as number))
        disconnect()
        model = createModel()
        geometry.value++
        offset.value = model ? model.top(first) : first * fixedHeight()
        const key = model?.keyAt(first)
        if (key !== undefined) pending = { key, align: 'start', passes: alignPasses }
        void nextTick(() => {
          syncOffset()
          connect()
        })
      },
    )
    function scrollTo(index: number, alignment: VirtualAlign) {
      controller?.stop()
      if (!model) {
        offset.value = fixedAlignment(
          index,
          keys.value.length,
          fixedHeight(),
          props.height,
          alignment,
        )
        return syncOffset()
      }
      if (rest !== undefined) clearTimeout(rest)
      rest = undefined
      scrolling = false
      pending = { key: model.keyAt(index)!, align: alignment, passes: alignPasses }
      model.shift = 0
      show(model.align(index, alignment, props.height))
      measureFresh()
    }
    expose({
      moveUp: (key) => order?.moveUp(key) ?? false,
      moveDown: (key) => order?.moveDown(key) ?? false,
      cancelReorder: () => order?.cancel(),
      async realizeKey(context) {
        const list = root.value
        const win = list?.ownerDocument.defaultView
        if (!list || !win || context.signal.aborted) return false
        controller?.stop()
        const key = choiceKey(context.key)
        let previous: { target: HTMLElement; rect: DOMRect } | undefined
        const deadline = win.performance.now() + 1500
        while (!context.signal.aborted && win.performance.now() < deadline) {
          const index = indexOf(context.key)
          if (index < 0 || root.value !== list || !list.isConnected) return false
          if (model) {
            if (pending?.key !== key) scrollTo(index, 'start')
          } else {
            offset.value = Math.min(
              index * fixedHeight(),
              Math.max(0, keys.value.length * fixedHeight() - props.height),
            )
            syncOffset()
          }
          await nextTick()
          await new Promise<void>((resolve) => {
            const finish = () => {
              win.cancelAnimationFrame(frame)
              win.clearTimeout(timer)
              context.signal.removeEventListener('abort', finish)
              resolve()
            }
            const frame = win.requestAnimationFrame(finish)
            const timer = win.setTimeout(finish, Math.max(0, deadline - win.performance.now()))
            context.signal.addEventListener('abort', finish)
            if (context.signal.aborted) finish()
          })
          if (context.signal.aborted) return false
          if (keys.value[index] !== context.key) {
            previous = undefined
            continue
          }
          const row = rowElements.get(key)
          const target = Array.from(
            row?.querySelectorAll<HTMLElement>('[data-mavis-shared-tag]') ?? [],
          ).find((el) => el.dataset.mavisSharedTag === context.tag)
          if (!target || !target.isConnected || !list.contains(target)) {
            previous = undefined
            continue
          }
          const rect = target.getBoundingClientRect()
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            previous?.target === target &&
            (['x', 'y', 'width', 'height'] as const).every(
              (side) => Math.abs(rect[side] - previous!.rect[side]) < 0.5,
            )
          )
            return true
          previous = { target, rect }
        }
        return false
      },
      scrollToIndex(index: number) {
        if (!Number.isInteger(index) || index < 0 || index >= props.items.length)
          throw new RangeError('List index is out of range.')
        scrollTo(index, 'start')
      },
      scrollToKey(key: ChoiceValue, options) {
        const alignment = virtualAlignment(options)
        const index = indexOf(key)
        if (index < 0) return false
        scrollTo(index, alignment)
        return true
      },
    } satisfies WebVirtualListHandle)
    return () => {
      if (!props.label.trim()) throw new TypeError('Virtual lists require a label.')
      if (!Number.isInteger(props.initialIndex) || props.initialIndex < 0)
        throw new RangeError('initialIndex must be a nonnegative integer.')
      virtualRowHeight(props.rowHeight, props.estimatedRowHeight)
      const state = window.value
      const indices = new Set(
        Array.from({ length: state.end - state.start }, (_, i) => state.start + i),
      )
      if (focusedIndex.value >= 0) indices.add(focusedIndex.value)
      if (retainedIndex.value >= 0) indices.add(retainedIndex.value)
      const measured = model
      const shift = measured?.shift ?? 0
      return h(
        'div',
        mergeProps(attrs, {
          ref: root,
          id: props.id,
          role: 'region',
          'aria-label': props.label,
          tabindex: 0,
          class: 'm-virtual-list',
          style: {
            height: `${props.height}px`,
            overflow: 'auto',
            position: 'relative',
            overflowAnchor: 'none',
            flexShrink: 0,
          },
          onScroll: () => {
            const next = root.value?.scrollTop ?? 0
            const own = written !== undefined && Math.abs(next - written) < 1
            written = undefined
            if (!own && next !== offset.value) {
              controller?.stop()
              if (measured) {
                pending = undefined
                scrolled()
              }
            }
            offset.value = next
            if (measured && gapShown()) fold()
          },
          ...(measured && {
            onTouchstartPassive: () => {
              held = true
            },
            onTouchendPassive: release,
            onTouchcancelPassive: release,
            // Dragging the scroll bar holds the content still like a finger does.
            onPointerdown: (event: PointerEvent) => {
              if (event.target !== root.value || event.pointerType === 'touch') return
              held = true
              root.value!.ownerDocument.addEventListener('pointerup', release, { once: true })
            },
          }),
          onFocusin: (event: FocusEvent) => {
            focusedKey.value = (event.target as HTMLElement).closest<HTMLElement>(
              '[data-m-list-key]',
            )?.dataset.mListKey
          },
          onFocusout: () =>
            void nextTick(() => {
              if (!root.value?.contains(document.activeElement)) focusedKey.value = undefined
            }),
        }),
        rendered.value.length
          ? [
              h(
                'div',
                {
                  role: 'list',
                  style: {
                    height: `${state.totalHeight + Math.max(0, shift)}px`,
                    position: 'relative',
                  },
                },
                [...indices]
                  .sort((a, b) => a - b)
                  .map((index) => {
                    const itemKey = keys.value[index]!
                    const key = choiceKey(itemKey)
                    return h(
                      'div',
                      {
                        key,
                        ref: (element: unknown) => {
                          if (element instanceof HTMLElement) {
                            if (rowElements.get(key) === element) return
                            rowElements.set(key, element)
                            if (!measured) return
                            elementKeys.set(element, key)
                            fresh.add(element)
                            return
                          }
                          const previous = rowElements.get(key)
                          rowElements.delete(key)
                          if (!previous) return
                          observer?.unobserve(previous)
                          elementKeys.delete(previous)
                          fresh.delete(previous)
                          waiting.delete(previous)
                        },
                        onVnodeBeforeUnmount: (node: { el?: unknown }) => {
                          if (node.el instanceof HTMLElement) notifyRecycling?.(node.el)
                        },
                        role: 'listitem',
                        'data-m-list-key': key,
                        'aria-posinset': index + 1,
                        'aria-setsize': rendered.value.length,
                        style: measured
                          ? {
                              position: 'absolute',
                              top: `${measured.top(index) + shift}px`,
                              left: 0,
                              right: 0,
                              boxSizing: 'border-box',
                            }
                          : {
                              position: 'absolute',
                              top: `${index * fixedHeight()}px`,
                              left: 0,
                              right: 0,
                              height: `${fixedHeight()}px`,
                              overflow: 'hidden',
                              boxSizing: 'border-box',
                            },
                      },
                      slots.default?.({
                        item: rendered.value[index],
                        index,
                        itemKey,
                      }),
                    )
                  }),
              ),
            ]
          : (slots.empty?.() ?? [h(MText, { text: props.emptyLabel, tone: 'muted' })]),
      )
    }
  },
})

export const MVirtualList = VirtualList as unknown as VirtualListComponent<
  { reorder?: WebVirtualReorderOptions },
  WebVirtualListHandle
>
