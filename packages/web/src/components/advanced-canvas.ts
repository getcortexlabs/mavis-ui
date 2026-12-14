import { defineComponent, h } from 'vue'
import { advancedCanvasProps } from '@getcortexlabs/mavis-core/vue'
import { useMotionRegion } from '../motion-region.js'

export const Canvas = defineComponent({
  props: advancedCanvasProps,
  setup(props, { slots }) {
    const region = useMotionRegion(() => props.motionRegion)
    return () =>
      h(
        'div',
        {
          ...region,
          style: {
            position: 'relative',
            height: `${props.height}px`,
            width: props.width === undefined ? '100%' : `${props.width}px`,
          },
        },
        slots.default?.(),
      )
  },
})
export const Scroll = defineComponent({
  setup(_, { slots }) {
    return () =>
      h('div', { style: { overflowX: 'auto', minWidth: 0, maxWidth: '100%' } }, slots.default?.())
  },
})
