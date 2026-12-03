import {
  computed,
  defineComponent,
  h,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  provide,
  ref,
  watch,
} from 'vue'
import {
  choiceKey,
  fixedAlignment,
  virtualAlignment,
  virtualAnchor,
  virtualKeys,
  virtualRowHeight,
  VirtualRows,
  virtualWindow,
  type ChoiceValue,
  type VirtualAlign,
  type VirtualListHandle,
} from '@getcortexlabs/mavis-core'
import {
  layoutDirection,
  virtualListProps,
  type VirtualListComponent,
} from '@getcortexlabs/mavis-core/vue'
import { useScrollSource } from '../motion-scroll.js'
import { useDesktopHost, useNode } from '../context.js'
import type { NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MText } from './text.js'

/** How long after the last scroll event the user counts as no longer scrolling. */
const scrollRest = 150
/** Alignment passes a far row gets while the rows around it are measured. */
const alignPasses = 8

const VirtualList = defineComponent({
  name: 'MVirtualList',
  inheritAttrs: false,
  props: virtualListProps,
  setup(props, { attrs, slots, expose }) {
    const host = useDesktopHost()
    const node = useNode()
    useScrollSource(host, () => props.motionScroll, node)
    provide(layoutDirection, 'column')
    const keys = computed(() => virtualKeys(props.items, props.itemKey))
    const offset = ref(0)
    const rows = new WeakMap<NativeNode, string>()
    // A row whose control has the keyboard stays while it scrolls away, as on the Web.
    const focused = ref<string>()
    const fixedHeight = () => props.rowHeight as number
    // Mavis lays the desktop out itself: a measured row's height is its frame after layout.
    const createModel = () => {
      if (props.rowHeight !== 'auto') return
      const model = new VirtualRows(virtualRowHeight('auto', props.estimatedRowHeight))
      model.setKeys(keys.value.map(choiceKey), props.items)
      return model
    }
    let model = createModel()
    const geometry = ref(0)
    const realized = new Map<string, NativeNode>()
    const window = computed(() => {
      if (!model)
        return virtualWindow(
          props.items.length,
          fixedHeight(),
          props.height,
          offset.value,
          props.overscan,
        )
      void geometry.value
      return model.range(props.height, offset.value - model.shift, props.overscan)
    })
    let expected: number | undefined
    /** Moves the native view once the content has the height the items give it. */
    function scrollTo(top: number) {
      offset.value = model
        ? model.clamp(top, props.height)
        : virtualWindow(props.items.length, fixedHeight(), props.height, top, 0).scrollTop
      expected = offset.value
      host.afterLayout(() => {
        if (node.value) host.backend.scrollTo(node.value, 0, offset.value)
      })
    }
    function focusedRow() {
      for (let current = host.backend.focused(); current; current = current.parent) {
        const key = rows.get(current)
        if (key !== undefined) return key
        if (current === node.value) return
      }
    }

    let scrolling = false
    let rest: ReturnType<typeof setTimeout> | undefined
    let pending: { key: string; align: VirtualAlign; passes: number } | undefined
    let width: number | undefined
    let stopLayout: (() => void) | undefined
    const logical = () => offset.value - (model?.shift ?? 0)
    /** Rows drawn off their logical place leave a gap or hide a row only at the ends. */
    function gapShown() {
      if (!model?.shift) return false
      const { shift } = model
      return (
        (shift > 0 ? offset.value < shift : offset.value <= 0.5) ||
        offset.value + props.height > model.totalHeight + shift + 0.5
      )
    }
    /** Puts the content at a logical offset without fighting a user who is scrolling. */
    function place(target: number) {
      if (!model) return
      geometry.value++
      if (scrolling) {
        model.shift = offset.value - target
        if (!gapShown()) return
      }
      model.shift = 0
      scrollTo(target)
    }
    function fold() {
      if (!model?.shift) return
      const target = offset.value - model.shift
      model.shift = 0
      geometry.value++
      scrollTo(target)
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
    /** After each layout the rows report the height their content took at the list's width. */
    function measure() {
      const list = node.value
      if (!model || !list?.frame) return
      const anchor = model.anchor(logical(), props.height)
      let changed = false
      if (width !== undefined && Math.abs(list.frame.width - width) > 0.5) {
        model.invalidate()
        changed = true
      }
      width = list.frame.width
      for (const [key, row] of realized)
        if (row.frame && row.native) changed = model.measure(key, row.frame.height) || changed
      if (!changed) return void align()
      geometry.value++
      if (!align()) place(model.restore(anchor, keys.value.map(choiceKey), props.height))
    }
    function connect() {
      if (!model || stopLayout) return
      stopLayout = host.onLayout(measure)
      host.layout()
    }
    function disconnect() {
      stopLayout?.()
      stopLayout = undefined
      if (rest !== undefined) clearTimeout(rest)
      rest = undefined
      scrolling = false
      pending = undefined
      width = undefined
      if (model?.shift) {
        offset.value = model.clamp(offset.value - model.shift, props.height)
        model.shift = 0
        geometry.value++
      }
    }
    onMounted(connect)
    onActivated(connect)
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)

    if (Number.isInteger(props.initialIndex) && props.initialIndex > 0) {
      if (model) {
        const key = model.keyAt(Math.min(props.initialIndex, model.count - 1))
        if (key !== undefined) pending = { key, align: 'start', passes: alignPasses }
        scrollTo(model.top(props.initialIndex))
      } else scrollTo(props.initialIndex * fixedHeight())
    }
    watch(keys, (next, previous) => {
      if (focused.value !== undefined && !next.some((key) => choiceKey(key) === focused.value))
        focused.value = undefined
      if (model) {
        const before = previous.map(choiceKey)
        const anchor = model.anchor(logical(), props.height)
        model.setKeys(next.map(choiceKey), props.items, (key) => realized.has(key))
        geometry.value++
        if (!align()) place(model.restore(anchor, before, props.height))
        return
      }
      const anchored = virtualAnchor(previous, next, fixedHeight(), props.height, offset.value)
      if (anchored !== offset.value) scrollTo(anchored)
    })
    watch(
      () => [props.rowHeight, props.estimatedRowHeight, props.height] as const,
      ([rowHeight, estimate], [previousHeight, previousEstimate]) => {
        if (
          (rowHeight === 'auto') === (previousHeight === 'auto') &&
          (rowHeight !== 'auto' || estimate === previousEstimate)
        ) {
          const top = logical()
          if (model) model.shift = 0
          geometry.value++
          return scrollTo(top)
        }
        // Switching between fixed and measured rows keeps the first row in view.
        const first = model
          ? model.indexAt(logical())
          : Math.floor(offset.value / (previousHeight as number))
        disconnect()
        model = createModel()
        geometry.value++
        if (model) {
          const key = model.keyAt(first)
          if (key !== undefined) pending = { key, align: 'start', passes: alignPasses }
          connect()
        }
        scrollTo(model ? model.top(first) : first * fixedHeight())
      },
    )
    function show(index: number, alignment: VirtualAlign) {
      if (!model)
        return scrollTo(
          fixedAlignment(index, keys.value.length, fixedHeight(), props.height, alignment),
        )
      if (rest !== undefined) clearTimeout(rest)
      rest = undefined
      scrolling = false
      model.shift = 0
      geometry.value++
      pending = { key: model.keyAt(index)!, align: alignment, passes: alignPasses }
      scrollTo(model.align(index, alignment, props.height))
    }
    expose({
      scrollToIndex(index: number) {
        if (!Number.isInteger(index) || index < 0 || index >= props.items.length)
          throw new RangeError('List index is out of range.')
        show(index, 'start')
      },
      scrollToKey(key: ChoiceValue, options) {
        const alignment = virtualAlignment(options)
        const index = keys.value.indexOf(key)
        if (index < 0) return false
        show(index, alignment)
        return true
      },
      // Shared navigation flights have no desktop driver: the row is brought into view and no
      // tagged surface is reported.
      async realizeKey(context) {
        const index = keys.value.indexOf(context.key)
        if (index >= 0 && !context.signal.aborted) show(index, 'start')
        return false
      },
    } satisfies VirtualListHandle)
    return () => {
      if (!props.label.trim()) throw new TypeError('Virtual lists require a label.')
      if (!Number.isInteger(props.initialIndex) || props.initialIndex < 0)
        throw new RangeError('initialIndex must be a nonnegative integer.')
      virtualRowHeight(props.rowHeight, props.estimatedRowHeight)
      const { start, end, totalHeight } = window.value
      const indices = new Set(Array.from({ length: end - start }, (_, index) => start + index))
      if (focused.value !== undefined) {
        const index = keys.value.findIndex((key) => choiceKey(key) === focused.value)
        if (index >= 0) indices.add(index)
      }
      const measured = model
      const shift = measured?.shift ?? 0
      return h(
        'scroll',
        {
          ref: node,
          scroll: 'y',
          direction: 'column',
          align: 'stretch',
          height: props.height,
          shrink: 0,
          role: 'list',
          ...hostAttrs('MVirtualList', { id: props.id }, attrs),
          label: props.label,
          onScroll: (at: { y: number }) => {
            if (node.value) host.scrolled(node.value)
            focused.value = focusedRow()
            const own = expected !== undefined && Math.abs(at.y - expected) < 1
            if (own) expected = undefined
            else if (measured && Math.abs(at.y - offset.value) >= 1) {
              pending = undefined
              scrolling = true
              if (rest !== undefined) clearTimeout(rest)
              rest = setTimeout(() => {
                rest = undefined
                scrolling = false
                fold()
              }, scrollRest)
            }
            offset.value = at.y
            if (measured && gapShown()) fold()
          },
        },
        props.items.length
          ? [
              h(
                'view',
                { layout: 'layers', height: totalHeight + Math.max(0, shift) },
                [...indices]
                  .sort((a, b) => a - b)
                  .map((index) => {
                    const itemKey = keys.value[index]!
                    const key = choiceKey(itemKey)
                    return h(
                      'view',
                      {
                        key,
                        ref: (row: unknown) => {
                          if (row) {
                            rows.set(row as NativeNode, key)
                            realized.set(key, row as NativeNode)
                          } else realized.delete(key)
                        },
                        direction: 'column',
                        align: 'stretch',
                        alignSelf: 'start',
                        ...(measured
                          ? { offsetY: measured.top(index) + shift }
                          : { height: fixedHeight(), offsetY: index * fixedHeight(), clip: true }),
                        role: 'listitem',
                      },
                      slots.default?.({ item: props.items[index], index, itemKey }),
                    )
                  }),
              ),
            ]
          : (slots.empty?.() ?? [h(MText, { text: props.emptyLabel, tone: 'muted' })]),
      )
    }
  },
})

/**
 * Only the rows in view exist, each placed inside a box as tall as the list: at its index times
 * the row height, or, for measured rows, after the heights the rows above it took.
 */
export const MVirtualList = VirtualList as unknown as VirtualListComponent
