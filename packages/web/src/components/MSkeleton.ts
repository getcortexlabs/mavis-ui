import { defineComponent, h, mergeProps, nextTick, onMounted, ref, watch } from 'vue'
import { createArrival, skeletonProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn } from './layout.js'
import { LoadingDecoration } from './LoadingDecoration.js'

const Arrival = createArrival({ Box: MBox, Column: MColumn })
const cycle = 1600

export const MSkeleton = defineComponent({
  name: 'MSkeleton',
  inheritAttrs: false,
  props: skeletonProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const hidden = ref(false)
    const phase = ref<string>()
    const handed = ref(false)
    let element: HTMLElement | undefined
    function visibility() {
      hidden.value = document.hidden
    }
    function synchronize() {
      if (!element?.isConnected) return
      const view = element.ownerDocument.defaultView!
      const bounds = element.getBoundingClientRect()
      const distance = (bounds.top + view.scrollY) * 0.9 + (bounds.left + view.scrollX) * 0.35
      phase.value = `${-((((Date.now() - distance) % cycle) + cycle) % cycle)}ms`
    }
    watch(
      () => props.loading,
      (loading, before) => {
        if (before && !loading) handed.value = true
        else if (loading) handed.value = false
      },
    )
    onMounted(() => {
      watch(
        () => props.effect !== 'shimmer' && props.animated && props.loading,
        (pulse, _, onCleanup) => {
          if (!pulse) return
          visibility()
          document.addEventListener('visibilitychange', visibility)
          onCleanup(() => document.removeEventListener('visibilitychange', visibility))
        },
        { immediate: true },
      )
      watch(
        () => props.effect === 'wave' && props.animated && props.loading,
        (wave) => {
          if (wave) void nextTick(synchronize)
          else phase.value = undefined
        },
        { immediate: true },
      )
    })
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
      return h(
        props.effect === 'shimmer' ? LoadingDecoration : MBox,
        mergeProps({ style: { alignSelf: stretch ? 'stretch' : 'flex-start' } }, attrs, {
          id: props.id,
          width: props.width,
          height: props.height,
          radius: props.radius,
          grow: props.grow,
          shrink: props.shrink,
          backgroundColor: theme.value.colors.border,
          class: 'm-skeleton',
          'data-animated': props.effect !== 'shimmer' && props.animated,
          'data-effect': props.effect,
          ...(props.effect === 'shimmer' ? { kind: 'shimmer', animated: props.animated } : {}),
          style: {
            animationPlayState: hidden.value ? 'paused' : 'running',
            animationDelay: phase.value,
            pointerEvents: 'none',
          },
          accessibilityHidden: true,
          tabindex: undefined,
          inert: true,
          onVnodeMounted: (vnode: { el: unknown }) => {
            element = vnode.el as HTMLElement
          },
          onVnodeBeforeUnmount: () => {
            element = undefined
          },
        }),
      )
    }
  },
})
