import { defineComponent, h, mergeProps, type PropType } from 'nativescript-vue'
import type { MotionRegion } from '@getcortexlabs/mavis-core/experimental'
import { useMotionRegion } from '../use-motion-region.js'

/** A plain layout that hosts a component's private layout region. */
export const MotionHost = defineComponent({
  inheritAttrs: false,
  props: {
    tag: { type: String, required: true },
    motionRegion: { type: Object as PropType<MotionRegion>, required: true },
  },
  setup(props, { attrs, slots }) {
    const region = useMotionRegion(() => props.motionRegion)
    return () => h(props.tag, mergeProps(attrs, region), slots.default?.())
  },
})
