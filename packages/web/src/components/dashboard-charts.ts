import {
  defineComponent,
  h,
  mergeProps,
  onMounted,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  ref,
} from 'vue'
import {
  createDashboardShape,
  createDonutChart,
  createSparkline,
  dashboardShapeProps,
  dashboardPlotProps,
} from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MNumberFlow } from './interactive.js'
import { ChartSight } from './ChartSight.js'
import { installMotionFeatures } from '../motion-features.js'
import { shapes } from '../features/effects.js'

import { layout } from '../features/layout.js'
installMotionFeatures([shapes, layout])
const Fallback = defineComponent({
  props: { ...dashboardShapeProps, hidden: Boolean },
  setup(props) {
    return () =>
      h(
        'svg',
        {
          viewBox: props.viewBox.join(' '),
          preserveAspectRatio: 'none',
          'aria-hidden': true,
          focusable: false,
          style: {
            display: 'block',
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            visibility: props.hidden ? 'hidden' : undefined,
            opacity: props.quiet ? 0.35 : undefined,
            transform:
              props.pull[0] || props.pull[1]
                ? `translate(${props.pull[0]}px, ${props.pull[1]}px)`
                : undefined,
          },
        },
        [
          h('path', {
            d: props.d,
            fill: 'none',
            stroke: props.color,
            'stroke-width': props.strokeWidth,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            pathLength: 1,
            'stroke-dasharray': `${Math.max(0, props.end - props.start)} 1`,
            'stroke-dashoffset': -props.start,
          }),
        ],
      )
  },
})
const Plot = defineComponent({
  inheritAttrs: false,
  props: dashboardPlotProps,
  emits: ['width'],
  setup(props, { attrs, slots, emit }) {
    const root = ref<HTMLElement>()
    let observer: ResizeObserver | undefined
    function connect() {
      if (observer || !root.value) return
      const measure = () => emit('width', root.value?.clientWidth ?? 0)
      observer = new ResizeObserver(measure)
      observer.observe(root.value)
      measure()
    }
    function disconnect() {
      observer?.disconnect()
      observer = undefined
    }
    onMounted(connect)
    onActivated(connect)
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)
    return () =>
      h(
        'div',
        mergeProps(attrs, {
          ref: root,
          'data-sparkline-plot': '',
          style: {
            height: props.height + 'px',
            width: '100%',
            minWidth: 0,
            minHeight: 0,
            display: 'grid',
            position: 'relative',
            overflow: 'hidden',
          },
        }),
        slots.default?.(),
      )
  },
})

const ui = {
  Box: MBox,
  Column: MColumn,
  Text: MText,
  Button: MButton,
  Shape: createDashboardShape(MBox, Fallback, 'web'),
  Sight: ChartSight,
}
export const MDonutChart = createDonutChart({ ...ui, NumberFlow: MNumberFlow }, 'web')
export const MSparkline = createSparkline({ ...ui, Plot }, 'web')
