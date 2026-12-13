import { defineComponent, h, type PropType, type VNode } from 'vue'
import { useRemovalLayout } from '@getcortexlabs/mavis-core/vue'
import { useMotionRegion } from '../motion-region.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

/** Semantic rows stay in the table; only their private presentation is transformed. */
export const MotionRows = defineComponent({
  props: {
    nodes: { type: Array as PropType<VNode[]>, required: true },
    tag: { type: String, default: 'tbody' },
  },
  setup(props) {
    // A filtered or deleted row leaves as a fading copy while the rows below close in.
    const region = useRemovalLayout(() => props.nodes.map((node) => node.key), {
      enter: true,
      focus: true,
    })
    const hooks = useMotionRegion(() => region)
    return () => h(props.tag, hooks, props.nodes)
  },
})
