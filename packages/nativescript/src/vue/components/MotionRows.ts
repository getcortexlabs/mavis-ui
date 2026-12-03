import { defineComponent, h, type PropType, type VNode } from 'nativescript-vue'
import { useRemovalLayout } from '@getcortexlabs/mavis-core/vue'
import { useMotionRegion } from '../use-motion-region.js'

export const MotionRows = defineComponent({
  props: { nodes: { type: Array as PropType<VNode[]>, required: true } },
  setup(props) {
    // A filtered or deleted row leaves as a fading copy while the rows below close in.
    const region = useRemovalLayout(() => props.nodes.map((node) => node.key), {
      enter: true,
      focus: true,
    })
    const hooks = useMotionRegion(() => region)
    return () =>
      h(
        'StackLayout',
        { ...hooks, verticalAlignment: 'top', horizontalAlignment: 'left' },
        props.nodes,
      )
  },
})
