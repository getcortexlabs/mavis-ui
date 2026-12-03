import { defineComponent, h, provide } from 'vue'
import { gridColumns, nonNegative, resolveSpace } from '@getcortexlabs/mavis-core'
import {
  columnProps,
  gridProps,
  layoutDirection,
  motionBoxProps,
  rowProps,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { boxProps, hostAttrs } from '../style.js'
import { useMotionSurface } from '../motion.js'
import { useMotionRegion } from '../motion-region.js'
import { useNode } from '../context.js'

function createLayout(name: string, direction: 'row' | 'column') {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: direction === 'row' ? rowProps : columnProps,
    setup(props, { attrs, slots }) {
      const { theme } = useMavisTheme()
      const shrink = useLayoutShrink()
      const node = useNode()
      useMotionRegion(() => props.motionRegion, node)
      provide(layoutDirection, direction)
      return () =>
        h(
          'view',
          {
            ref: node,
            ...boxProps(theme.value, props, shrink.value),
            direction,
            justify: props.justify,
            align: props.align,
            wrap: props.wrap || undefined,
            gap: resolveSpace(theme.value, props.gap ?? 'none'),
            ...hostAttrs(name, props, attrs),
          },
          slots.default?.(),
        )
    },
  })
}

export const MRow = createLayout('MRow', 'row')
export const MColumn = createLayout('MColumn', 'column')

/** Children share one cell and overlap in order, the last one on top. */
export const MBox = defineComponent({
  name: 'MBox',
  inheritAttrs: false,
  props: motionBoxProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const node = useNode()
    useMotionSurface(() => props.motionSurface, node)
    useMotionRegion(() => props.motionRegion, node)
    return () =>
      h(
        'view',
        {
          ref: node,
          ...boxProps(theme.value, props, shrink.value),
          layout: 'layers',
          borderWidth:
            props.borderWidth === undefined
              ? undefined
              : nonNegative(props.borderWidth, 'borderWidth'),
          borderColor: props.borderColor,
          ...hostAttrs('MBox', props, attrs),
        },
        slots.default?.(),
      )
  },
})

export const MGrid = defineComponent({
  name: 'MGrid',
  inheritAttrs: false,
  props: gridProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const node = useNode()
    useMotionRegion(() => props.motionRegion, node)
    provide(layoutDirection, 'column')
    return () => {
      const gap = resolveSpace(theme.value, props.gap ?? 'none')
      gridColumns(props.columns, props.minColumnWidth, gap)
      return h(
        'view',
        {
          ref: node,
          ...boxProps(theme.value, props, shrink.value),
          layout: 'grid',
          columns: props.columns,
          minColumnWidth: props.minColumnWidth,
          gap,
          ...hostAttrs('MGrid', props, attrs),
        },
        slots.default?.(),
      )
    }
  },
})
