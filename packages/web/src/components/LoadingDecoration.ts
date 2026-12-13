import { defineComponent, h, mergeProps, type PropType } from 'vue'
import { skeletonProps, useLoadingDecoration } from '@getcortexlabs/mavis-core/vue'
import { MBox } from './layout.js'
import { installMotionFeatures } from '../motion-features.js'
import { loading } from '../features/paint.js'

installMotionFeatures([loading])

export const LoadingDecoration = defineComponent({
  name: 'MavisLoadingDecoration',
  inheritAttrs: false,
  props: {
    ...skeletonProps,
    kind: { type: String as PropType<'shimmer' | 'dots' | 'bars' | 'ring'>, required: true },
    color: { type: String, default: undefined },
    size: { type: Number, default: 24 },
  },
  setup(props, { attrs }) {
    const surface = useLoadingDecoration(() => ({
      kind: props.kind,
      animated: props.animated,
      size: props.size,
      color: props.color,
    }))
    return () =>
      h(
        MBox,
        mergeProps(attrs, {
          id: props.id,
          width: props.width,
          height: props.height,
          radius: props.radius,
          grow: props.grow,
          shrink: props.shrink,
          motionSurface: surface,
          accessibilityHidden: true,
          inert: '',
          'aria-hidden': 'true',
          style: { pointerEvents: 'none' },
        }),
      )
  },
})
