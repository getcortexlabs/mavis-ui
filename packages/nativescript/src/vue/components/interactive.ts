import type { EventData, ScrollView } from '@nativescript/core'
import { defineComponent, h, mergeProps, type PropType } from 'nativescript-vue'
import {
  createNumberFlow,
  createSortableList,
  createSwipeActions,
  sortableScrollProps,
} from '@getcortexlabs/mavis-core/vue'
import type { MotionRegion, MotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { numberFlowFormatter } from '../../native/number-flow-format'
import { useScrollMotion } from '../use-scroll-motion.js'
import { useMotionSurface } from '../use-motion-surface.js'
import { useMotionRegion } from '../use-motion-region.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MIcon } from './MIcon.js'
import { MButton } from './MButton.js'
import { MMenu } from './navigation.js'

const SortableScroll = defineComponent({
  name: 'MSortableScroll',
  props: sortableScrollProps,
  setup(props, { slots }) {
    const motion = useScrollMotion(() => props.source)
    let positioned = false
    const onLayoutChanged = (event: EventData) => {
      const view = event.object as ScrollView
      if (positioned || !view.scrollableWidth) return
      positioned = true
      view.scrollToHorizontalOffset(view.scrollableWidth, false)
    }
    return () =>
      h(
        'ScrollView',
        {
          ...motion,
          height: props.height,
          orientation: props.orientation,
          ...(props.orientation === 'horizontal' && props.direction === 'rtl'
            ? { onLayoutChanged }
            : {}),
        },
        slots.default?.(),
      )
  },
})
const SortableBody = defineComponent({
  name: 'MSortableBody',
  props: {
    motionSurface: Object as PropType<MotionSurface>,
    motionRegion: Object as PropType<MotionRegion>,
    orientation: sortableScrollProps.orientation,
    direction: sortableScrollProps.direction,
  },
  setup(props, { slots }) {
    const motion = mergeProps(
      useMotionSurface(() => props.motionSurface),
      useMotionRegion(() => props.motionRegion),
    )
    return () =>
      props.orientation === 'horizontal'
        ? h(
            'FlexboxLayout',
            {
              ...motion,
              flexDirection: props.direction === 'rtl' ? 'row-reverse' : 'row',
              alignItems: 'center',
              padding: 6,
            },
            slots.default?.(),
          )
        : h('StackLayout', { ...motion, padding: 6 }, slots.default?.())
  },
})
const ui = { Box: MBox, Column: MColumn, Row: MRow, Text: MText, Button: MButton, Menu: MMenu }
export const MNumberFlow = createNumberFlow(MText, 'native', numberFlowFormatter, {
  Row: MRow,
  Icon: MIcon,
})
export const MSortableList = createSortableList(
  { ...ui, Scroll: SortableScroll, ListBody: SortableBody },
  'native',
)
export const MSwipeActions = createSwipeActions(
  { ...ui, onOpen: (surface) => surface.haptic('light') },
  'native',
)
export { MResizablePanels } from './MResizablePanels.js'
export { MImageCompare } from './MImageCompare.js'

export { MImageViewer } from './MImageViewer.js'
