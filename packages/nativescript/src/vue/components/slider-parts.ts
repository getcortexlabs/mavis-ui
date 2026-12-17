import { computed, defineComponent, h, ref } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { haptic, reducedMotion } from '@rafaelaugusto/jolt'
import { useComponentState, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { MBox } from './layout.js'

export function stepTick(enabled: boolean, view: View) {
  if (enabled && !reducedMotion()) haptic('light', { view })
}

export function useTrack(inset: number) {
  const width = ref(0)
  const rtl = ref(false)
  const travel = computed(() => Math.max(0, width.value - 2 * inset))
  const position = (ratio: number) => (rtl.value ? 1 - ratio : ratio) * travel.value
  function measure(event: EventData) {
    const view = event.object as View
    rtl.value =
      view.android?.getLayoutDirection() === 1 ||
      view.ios?.effectiveUserInterfaceLayoutDirection === 1
    width.value = view.getActualSize().width
  }
  const { theme } = useMavisTheme()
  function ticks(steps: number, low: number, high: number, top: number) {
    if (steps > 20 || !travel.value) return []
    const colors = theme.value.colors
    return Array.from({ length: steps + 1 }, (_, index) =>
      h('StackLayout', {
        key: 'tick' + index,
        left: inset + position(index / steps) - 1.5,
        top,
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: index > low && index < high ? colors.onPrimary : colors.primary,
        accessibilityHidden: true,
        isUserInteractionEnabled: false,
      }),
    )
  }
  return { width, travel, rtl, position, measure, ticks }
}

/** Measure the actual formatted label. Large text and values close to either edge stay on the track. */
export const SliderBubble = defineComponent({
  props: {
    text: { type: String, required: true },
    width: { type: Number, required: true },
    center: { type: Number, required: true },
    active: Boolean,
  },
  setup(props) {
    const { theme } = useMavisTheme()
    const label = ref(0)
    const motion = useComponentState(
      () => ({
        x: Math.max(0, Math.min(props.width - label.value, props.center - label.value / 2)),
        opacity: props.active ? 1 : 0,
        scale: props.active ? 1 : 0.7,
      }),
      'feedback',
    )
    return () =>
      h(
        MBox,
        {
          motionSurface: motion,
          accessibilityHidden: true,
          isUserInteractionEnabled: false,
          horizontalAlignment: 'left',
          onLayoutChanged: (event: EventData) => {
            label.value = (event.object as View).getActualSize().width
          },
        },
        () =>
          h('Label', {
            text: props.text,
            accessibilityHidden: true,
            textWrap: true,
            style: {
              fontSize: 13,
              padding: '4 8',
              borderRadius: 10,
              backgroundColor: theme.value.colors.primary,
              color: theme.value.colors.onPrimary,
            },
          }),
      )
  },
})
