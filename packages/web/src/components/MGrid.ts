import { useMotionRegion } from '../motion-region.js'
import {
  Fragment,
  cloneVNode,
  createVNode,
  defineComponent,
  h,
  mergeProps,
  provide,
  shallowRef,
  watch,
  type VNode,
} from 'vue'
import { gridColumns, gridSpan, resolveSpace } from '@getcortexlabs/mavis-core'
import {
  gridProps,
  layoutDirection,
  useLayoutShrink,
  useMavisTheme,
  useComponentLayout,
  viewAttrs,
} from '@getcortexlabs/mavis-core/vue'
import { boxStyle, webAttrs } from '../style.js'
import { useContentWidth } from '../content-width.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

export const MGrid = defineComponent({
  name: 'MGrid',
  inheritAttrs: false,
  props: gridProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    provide(layoutDirection, 'column')
    const element = shallowRef<HTMLElement>()
    const width = useContentWidth(element, () => props.minColumnWidth !== undefined)
    let measured = false
    watch(
      width,
      () => {
        measured = width.value !== undefined
      },
      { flush: 'post' },
    )
    const automatic = useComponentLayout(
      () =>
        gridColumns(
          props.columns,
          props.minColumnWidth,
          resolveSpace(theme.value, props.gap ?? 'none'),
          width.value,
        ),
      false,
      // Establish the initial responsive layout before capturing animated changes.
      () => props.minColumnWidth === undefined || measured,
    )
    const motion = useMotionRegion(() => props.motionRegion ?? automatic)
    return () => {
      const gap = resolveSpace(theme.value, props.gap ?? 'none')
      const columns = gridColumns(props.columns, props.minColumnWidth, gap, width.value)
      const spanned = (nodes: VNode[]): VNode[] =>
        nodes.map((child) => {
          if (child.type === Fragment && Array.isArray(child.children)) {
            const inner = child.children as VNode[]
            const next = spanned(inner)
            return next.every((node, index) => node === inner[index])
              ? child
              : createVNode(Fragment, { key: child.key ?? undefined }, next)
          }
          if (child.props?.columnSpan == null) return child
          return cloneVNode(child, {
            columnSpan: undefined,
            style: { gridColumn: `span ${gridSpan(child.props.columnSpan, columns)}` },
          })
        })
      return h(
        'div',
        mergeProps(
          {
            ...motion,
            ref: element,
            class: 'm-grid',
            style: {
              ...boxStyle(theme.value, props, shrink.value),
              display: 'grid',
              gap: `${gap}px`,
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            },
          },
          webAttrs({ ...attrs, ...viewAttrs(props) }),
        ),
        spanned(slots.default?.() ?? []),
      )
    }
  },
})
