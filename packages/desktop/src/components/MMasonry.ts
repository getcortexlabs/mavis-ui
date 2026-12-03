import { defineComponent, h, onMounted } from 'vue'
import {
  advancedCanvasProps,
  advancedCellProps,
  createMasonry,
  type AdvancedUI,
  type ChartSight,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { useMotionRegion } from '../motion-region.js'
import { hostAttrs } from '../style.js'
import { MBox } from './layout.js'
import { MText } from './text.js'
import { useFrame } from './structure-frame.js'

const Host = defineComponent({
  name: 'MavisMasonryHost',
  inheritAttrs: false,
  props: { id: String, label: String },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          role: 'group',
          ...hostAttrs('MMasonry', { id: props.id }, attrs),
          label: props.label,
        },
        slots.default?.(),
      )
  },
})

/** Reports the width the layout gave it, which is the width the columns are made from. */
const Measure = defineComponent({
  name: 'MavisMasonryMeasure',
  emits: { width: (_width: number) => true },
  setup(_, { slots, emit }) {
    const node = useNode()
    let last = -1
    useFrame(node, ({ width }) => {
      if (width > 0 && Math.abs(width - last) > 0.5) emit('width', (last = width))
    })
    return () => h('view', { ref: node, direction: 'column', align: 'stretch' }, slots.default?.())
  },
})

const Canvas = defineComponent({
  name: 'MavisMasonryCanvas',
  props: advancedCanvasProps,
  setup(props, { slots }) {
    const node = useNode()
    useMotionRegion(() => props.motionRegion, node)
    return () =>
      h(
        'view',
        { ref: node, layout: 'layers', width: props.width, height: props.height },
        slots.default?.(),
      )
  },
})

/** A tile at its place in the canvas. It keeps its natural height and reports it. */
const Cell = defineComponent({
  name: 'MavisMasonryCell',
  inheritAttrs: false,
  props: advancedCellProps,
  emits: { height: (_height: number) => true },
  setup(props, { slots, emit }) {
    const node = useNode()
    let last = -1
    useFrame(node, ({ height }) => {
      if (props.measure && Math.abs(height - last) > 0.5) emit('height', (last = height))
    })
    return () =>
      h(
        'view',
        {
          ref: node,
          direction: 'column',
          align: 'stretch',
          justifySelf: 'start',
          alignSelf: 'start',
          width: props.width,
          height: props.height,
          offsetX: props.x,
          offsetY: props.y,
        },
        slots.default?.(),
      )
  },
})

/** A desktop window has no intersection observer: the tiles are in sight once they are mounted. */
const Sight = defineComponent({
  name: 'MavisMasonrySight',
  emits: { sight: (_state: ChartSight) => true },
  setup(_, { slots, emit }) {
    const host = useDesktopHost()
    onMounted(() => emit('sight', { visible: true, reduced: host.reducedMotion() }))
    return () => slots.default?.()
  },
})

/** Columns from the shared `masonryLayout`: the component itself is the one the Web uses. */
export const MMasonry = createMasonry(
  { Box: MBox, Text: MText, Host, Measure, Canvas, Cell, Sight } as unknown as AdvancedUI,
  'native',
)
