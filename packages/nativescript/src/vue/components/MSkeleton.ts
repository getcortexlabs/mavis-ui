import { defineComponent, h, mergeProps, ref, shallowRef, watch } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { skeletonPulse, skeletonWave } from '@getcortexlabs/mavis-core'
import {
  createArrival,
  skeletonProps,
  useMavisTheme,
  useMotionLoop,
} from '@getcortexlabs/mavis-core/vue'
import { useMotionEnvironment } from '../use-motion-environment.js'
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
    const view = shallowRef<View>()
    const environment = useMotionEnvironment()
    /** Every wave placeholder keeps one clock; the wave runs down and across the window. */
    function wave() {
      const target = view.value
      if (props.effect !== 'wave' || !target?.isLoaded) return 0
      const origin = target.getLocationInWindow?.()
      return origin ? skeletonWave(origin) : 0
    }
    const pulse = useMotionLoop(
      () =>
        props.effect !== 'shimmer' && props.animated && props.loading && !environment.state.reduced,
      () => skeletonPulse(wave()),
      () => environment.state.paused,
    )
    watch(
      () => props.loading,
      (loading, before) => {
        if (before && !loading) handed.value = true
        else if (loading) handed.value = false
      },
    )

    return () => {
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
        mergeProps(
          {
            style: {
              alignSelf:
                props.width === undefined || props.width === 'auto' ? 'stretch' : 'flex-start',
            },
          },
          attrs,
          {
            id: props.id,
            width: props.width,
            height: props.height,
            radius: props.radius,
            grow: props.grow,
            shrink: props.shrink,
            backgroundColor: theme.value.colors.border,
            accessible: false,
            accessibilityHidden: true,
            isUserInteractionEnabled: false,
            ...(shimmer
              ? { kind: 'shimmer', animated: props.animated }
              : {
                  motionSurface: pulse,
                  onLoaded: [
                    environment.handlers.onLoaded,
                    (event: EventData) => {
                      view.value = event.object as View
                    },
                  ],
                  onUnloaded: [
                    environment.handlers.onUnloaded,
                    () => {
                      view.value = undefined
                    },
                  ],
                }),
          },
        ),
      )
    }
  },
})
