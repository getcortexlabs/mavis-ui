import { defineComponent, h, mergeProps, nextTick, ref, shallowRef, watch } from 'vue'
import { skeletonPulse, skeletonWave } from '@getcortexlabs/mavis-core'
import {
  createArrival,
  skeletonProps,
  useMavisTheme,
  useHandover,
  useMotionLoop,
} from '@getcortexlabs/mavis-core/vue'
import { length } from '../style.js'
import { useMotionSurface } from '../use-motion-surface.js'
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
    // The placeholder stays over the arriving content, out of the layout, and fades as it lands.
    const fading = ref(false)
    const handover = useHandover(() => {
      fading.value = false
    })
    const handoverMotion = useMotionSurface(() => (fading.value ? handover : undefined))
    watch(
      () => props.loading,
      (loading, before) => {
        if (before && !loading) {
          handed.value = true
          fading.value = Boolean(slots.default)
          void nextTick(() => {
            if (fading.value && !handover.available) fading.value = false
          })
        } else if (loading) {
          handed.value = false
          fading.value = false
        }
      },
    )
    return () => {
      const stretch = props.width === undefined || props.width === 'auto'
      if (!props.loading)
        return slots.default
          ? h(
              MBox,
              {
                grow: props.grow,
                shrink: props.shrink,
                style: { alignSelf: 'stretch', position: 'relative' },
              },
              () => [
                h(Arrival, { animated: handed.value, index: props.index }, slots),
                fading.value
                  ? h(MBox, {
                      ...handoverMotion,
                      width: props.width,
                      height: props.height,
                      radius: props.radius,
                      backgroundColor: theme.value.colors.border,
                      class: 'm-skeleton',
                      'data-leaving': '',
                      accessibilityHidden: true,
                      style: {
                        position: 'absolute',
                        top: 0,
                        insetInlineStart: 0,
                        width: stretch ? '100%' : length(props.width),
                        pointerEvents: 'none',
                      },
                    })
                  : null,
              ],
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
