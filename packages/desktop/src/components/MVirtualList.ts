import { computed, defineComponent, h, provide, ref, watch } from 'vue'
import {
  choiceKey,
  virtualAnchor,
  virtualKeys,
  virtualWindow,
  type VirtualListHandle,
} from '@getcortexlabs/mavis-core'
import {
  layoutDirection,
  virtualListProps,
  type VirtualListComponent,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MText } from './text.js'

const VirtualList = defineComponent({
  name: 'MVirtualList',
  inheritAttrs: false,
  props: virtualListProps,
  setup(props, { attrs, slots, expose }) {
    const host = useDesktopHost()
    const node = useNode()
    provide(layoutDirection, 'column')
    const keys = computed(() => virtualKeys(props.items, props.itemKey))
    const offset = ref(0)
    const rows = new WeakMap<NativeNode, string>()
    // A row whose control has the keyboard stays while it scrolls away, as on the Web.
    const focused = ref<string>()
    const window = computed(() =>
      virtualWindow(
        props.items.length,
        props.rowHeight,
        props.height,
        offset.value,
        props.overscan,
      ),
    )
    /** Moves the native view once the content has the height the items give it. */
    function scrollTo(top: number) {
      offset.value = virtualWindow(
        props.items.length,
        props.rowHeight,
        props.height,
        top,
        0,
      ).scrollTop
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
    if (Number.isInteger(props.initialIndex) && props.initialIndex > 0)
      scrollTo(props.initialIndex * props.rowHeight)
    watch(keys, (next, previous) => {
      if (focused.value !== undefined && !next.some((key) => choiceKey(key) === focused.value))
        focused.value = undefined
      const anchored = virtualAnchor(previous, next, props.rowHeight, props.height, offset.value)
      if (anchored !== offset.value) scrollTo(anchored)
    })
    watch(
      () => [props.rowHeight, props.height],
      () => scrollTo(offset.value),
    )
    expose({
      scrollToIndex(index: number) {
        if (!Number.isInteger(index) || index < 0 || index >= props.items.length)
          throw new RangeError('List index is out of range.')
        scrollTo(index * props.rowHeight)
      },
      // Shared navigation flights have no desktop driver: the row is brought into view and no
      // tagged surface is reported.
      async realizeKey(context) {
        const index = keys.value.indexOf(context.key)
        if (index >= 0 && !context.signal.aborted) scrollTo(index * props.rowHeight)
        return false
      },
    } satisfies VirtualListHandle)
    return () => {
      if (!props.label.trim()) throw new TypeError('Virtual lists require a label.')
      if (!Number.isInteger(props.initialIndex) || props.initialIndex < 0)
        throw new RangeError('initialIndex must be a nonnegative integer.')
      const { start, end, totalHeight } = window.value
      const indices = new Set(Array.from({ length: end - start }, (_, index) => start + index))
      if (focused.value !== undefined) {
        const index = keys.value.findIndex((key) => choiceKey(key) === focused.value)
        if (index >= 0) indices.add(index)
      }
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
            focused.value = focusedRow()
            offset.value = at.y
          },
        },
        props.items.length
          ? [
              h(
                'view',
                { layout: 'layers', height: totalHeight },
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
                          if (row) rows.set(row as NativeNode, key)
                        },
                        direction: 'column',
                        align: 'stretch',
                        alignSelf: 'start',
                        height: props.rowHeight,
                        offsetY: index * props.rowHeight,
                        clip: true,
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

/** Only the rows in view exist: each one is placed by its index inside a box as tall as the list. */
export const MVirtualList = VirtualList as unknown as VirtualListComponent
