import { defineComponent, h, type PropType } from 'vue'
import { createGauge } from '@getcortexlabs/mavis-core/vue'
import type { gaugeGeometry } from '@getcortexlabs/mavis-core'
import { MBox, MColumn } from './layout.js'
import { MText } from './MText.js'
import { MNumberFlow } from './interactive.js'
import { ChartSight } from './ChartSight.js'
import { installMotionFeatures } from '../motion-features.js'
import { shapes } from '../features/effects.js'

installMotionFeatures([shapes])

const GaugeFallback = defineComponent({
  props: {
    geometry: { type: Object as PropType<ReturnType<typeof gaugeGeometry>>, required: true },
    size: Number,
    strokeWidth: Number,
    color: String,
    track: String,
    bands: {
      type: Array as PropType<readonly { start: number; end: number; color: string }[]>,
      default: () => [],
    },
    hidden: Boolean,
  },
  setup(props) {
    return () =>
      h(
        'svg',
        {
          viewBox: props.geometry.viewBox.join(' '),
          width: '100%',
          height: '100%',
          'aria-hidden': true,
          style: { gridArea: '1 / 1', visibility: props.hidden ? 'hidden' : 'visible' },
        },
        [
          h('path', {
            d: props.geometry.path,
            fill: 'none',
            stroke: props.track,
            'stroke-width': props.strokeWidth,
            'stroke-linecap': 'round',
          }),
          ...props.bands.map((band, index) =>
            h('path', {
              key: index,
              d: props.geometry.path,
              fill: 'none',
              stroke: band.color,
              'stroke-width': props.strokeWidth,
              pathLength: 1,
              'stroke-dasharray': `0 ${band.start} ${band.end - band.start} 1`,
            }),
          ),
          h('path', {
            d: props.geometry.path,
            fill: 'none',
            stroke: props.color,
            'stroke-width': props.strokeWidth,
            'stroke-linecap': 'round',
            pathLength: 1,
            'stroke-dasharray': `${props.geometry.ratio} 1`,
          }),
        ],
      )
  },
})
export const MGauge = createGauge(
  {
    Box: MBox,
    Column: MColumn,
    Text: MText,
    NumberFlow: MNumberFlow,
    GaugeFallback,
    Sight: ChartSight,
  },
  'web',
)
