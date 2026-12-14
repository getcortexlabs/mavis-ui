import { defineComponent, h, type PropType, type VNode } from 'vue'
import { useRemovalLayout } from '@getcortexlabs/mavis-core/vue'
import { useMotionRegion } from '../motion-region.js'
import { prepareRows, ensureLayout } from '../initial-layout.js'

ensureLayout()

/** Semantic rows stay in the table; only their private presentation is transformed. */
export const MotionRows = defineComponent({
  props: {
    nodes: { type: Array as PropType<VNode[]>, required: true },
    tag: { type: String, default: 'tbody' },
    order: Array as PropType<readonly unknown[]>,
  },
  setup(props) {
    // A filtered or deleted row leaves as a fading copy while the rows below close in.
    // A window recycling its edges is not a data removal.
    let prior = props.order
    const region = useRemovalLayout(() => props.nodes.map((node) => node.key), {
      enter: true,
      focus: true,
      enabled: () => {
        const changed = !props.order || prior !== props.order
        prior = props.order
        return changed
      },
    })
    const hooks = useMotionRegion(() => region)
    return () =>
      h(props.tag, { ...hooks, onPointerenter: prepareRows, onFocusin: prepareRows }, props.nodes)
  },
})
