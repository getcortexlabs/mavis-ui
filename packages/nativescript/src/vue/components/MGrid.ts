import { useMotionRegion } from '../use-motion-region.js'
import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  createVNode,
  defineComponent,
  h,
  mergeProps,
  provide,
  shallowRef,
  type VNode,
} from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { gridColumns, gridSpan, resolveSpace } from '@getcortexlabs/mavis-core'
import {
  gridProps,
  layoutDirection,
  useLayoutShrink,
  useMavisTheme,
  useComponentLayout,
} from '@getcortexlabs/mavis-core/vue'
import { boxStyle } from '../props.js'
import { useNativeViewAttrs } from '../accessibility.js'
import './layout.js'
import { useOverlayLayout } from '../screen-overlay.js'

export const MGrid = defineComponent({
  name: 'MGrid',
  inheritAttrs: false,
  props: gridProps,
  setup(props, { attrs, slots }) {
    const overlay = useOverlayLayout()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const nativeAttrs = useNativeViewAttrs(props)
    provide(layoutDirection, 'column')
    const width = shallowRef<number>()
    const automatic = useComponentLayout(
      () =>
        gridColumns(
          props.columns,
          props.minColumnWidth,
          resolveSpace(theme.value, props.gap ?? 'none'),
          width.value,
        ),
      false,
    )
    const motion = useMotionRegion(() => props.motionRegion ?? automatic)
    return () => {
      const gap = resolveSpace(theme.value, props.gap ?? 'none')
      const count = gridColumns(props.columns, props.minColumnWidth, gap, width.value)
      let index = 0
      let slot = 0
      // Keep fragment boundaries so independently keyed slot groups retain their identity.
      const place = (nodes: VNode[]): VNode[] =>
        nodes.flatMap((child) => {
          if (child.type === Fragment)
            return [
              createVNode(
                Fragment,
                { key: child.key ?? undefined },
                place(child.children as VNode[]),
              ),
            ]
          if (child.type === Comment || (child.type === Text && !String(child.children).trim()))
            return []
          const cell = index++
          const span = gridSpan(child.props?.columnSpan, count)
          // A child that does not fit in what is left of the row starts the next one.
          if ((slot % count) + span > count) slot += count - (slot % count)
          const at = slot
          slot += span
          return [
            h(
              'MavisBox',
              {
                ...overlay({}),
                key: child.key ?? cell,
                col: (at % count) * 2,
                row: Math.floor(at / count) * 2,
                ...(span > 1 ? { colSpan: span * 2 - 1 } : {}),
              },
              [
                child.props?.columnSpan == null
                  ? child
                  : cloneVNode(child, { columnSpan: undefined }),
              ],
            ),
          ]
        })
      const children = place(slots.default?.() ?? [])
      const rows = Math.ceil(slot / count)
      return h(
        'MavisBox',
        mergeProps(
          overlay(attrs),
          { style: boxStyle(theme.value, props, shrink.value) },
          nativeAttrs(),
          attrs,
        ),
        [
          h(
            'GridLayout',
            {
              ...overlay({}),
              ...motion,
              columns: Array.from({ length: count }, () => '*').join(`,${gap},`),
              rows: Array.from({ length: rows }, () => 'auto').join(`,${gap},`),
              onLayoutChanged: (event: EventData) => {
                width.value = (event.object as View).getActualSize().width
              },
            },
            children,
          ),
        ],
      )
    }
  },
})
