import { defineComponent, h, mergeProps, ref, shallowRef, watch } from 'vue'
import { skeletonPulse, skeletonWave } from '@getcortexlabs/mavis-core'
import {
  createArrival,
  skeletonProps,
  useMavisTheme,
  useMotionLoop,
} from '@getcortexlabs/mavis-core/vue'
import { useMotionEnvironment } from '../motion-environment.js'
import { MBox, MColumn } from './layout.js'
import { LoadingDecoration } from './LoadingDecoration.js'

const Arrival = createArrival({ Box: MBox, Column: MColumn })

export const MSkeleton = defineComponent({
  name: 'MSkeleton',
  inheritAttrs: false,
  props: skeletonProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const handed = ref(false)
    const element = shallowRef<HTMLElement>()
    const environment = useMotionEnvironment(element)
    /** Every wave placeholder keeps one clock; the wave runs down and across the page. */
    function wave() {
      const target = element.value
      if (props.effect !== 'wave' || !target?.isConnected) return 0
      const view = target.ownerDocument.defaultView!
      const bounds = target.getBoundingClientRect()
      return skeletonWave({ x: bounds.left + view.scrollX, y: bounds.top + view.scrollY })
    }
    // The same pulse as the other renderers, through the region's Jolt runtime.
    const pulse = useMotionLoop(
      () => props.effect !== 'shimmer' && props.animated && props.loading && !environment.reduced,
      () => skeletonPulse(wave()),
      () => environment.paused,
    )
    watch(
      () => props.loading,
      (loading, before) => {
        if (before && !loading) handed.value = true
        else if (loading) handed.value = false
      },
    )
    return () => {
      const stretch = props.width === undefined || props.width === 'auto'
      if (!props.loading)
        return slots.default
          ? h(
              Arrival,
              {
                animated: handed.value,
                index: props.index,
                grow: props.grow,
                shrink: props.shrink,
                style: { alignSelf: 'stretch' },
              },
              slots,
            )
          : null
      const shimmer = props.effect === 'shimmer'
      return h(
        shimmer ? LoadingDecoration : MBox,
        mergeProps({ style: { alignSelf: stretch ? 'stretch' : 'flex-start' } }, attrs, {
          id: props.id,
          width: props.width,
          height: props.height,
          radius: props.radius,
          grow: props.grow,
          shrink: props.shrink,
          backgroundColor: theme.value.colors.border,
          class: 'm-skeleton',
          'data-animated': !shimmer && props.animated,
          'data-effect': props.effect,
          ...(shimmer ? { kind: 'shimmer', animated: props.animated } : { motionSurface: pulse }),
          style: { pointerEvents: 'none' },
          accessibilityHidden: true,
          tabindex: undefined,
          inert: true,
          onVnodeMounted: (vnode: { el: unknown }) => {
            element.value = vnode.el as HTMLElement
          },
          onVnodeBeforeUnmount: () => {
            element.value = undefined
          },
        }),
      )
    }
  },
})
