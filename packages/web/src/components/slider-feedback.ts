import { haptic } from '@rafaelaugusto/jolt/web/haptics'
import { defineComponent, h, ref, watch, onBeforeUnmount, onDeactivated } from 'vue'
import { useComponentPaint } from '../component-motion.js'
import { useMotionContext } from '../motion-context.js'

export function useSliderFeedback(props: {
  hapticOnStep: boolean
  disabled: boolean
  readonly?: boolean
}) {
  const context = useMotionContext()
  let lease: ReturnType<typeof context.acquire> | undefined
  const engaged = ref<number | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  function engage(thumb: number) {
    clearTimeout(timer)
    engaged.value = thumb
  }
  function clear() {
    clearTimeout(timer)
    engaged.value = null
    lease?.release()
    lease = undefined
  }
  function disengage(delay: number) {
    clearTimeout(timer)
    timer = setTimeout(clear, delay)
  }
  onBeforeUnmount(clear)
  onDeactivated(clear)
  watch(() => props.disabled || props.readonly, clear)
  function tick(input: HTMLInputElement) {
    if (!props.hapticOnStep) return
    lease ??= context.acquire(input.ownerDocument)
    haptic(lease.runtime, 'light')
    if (engaged.value === null) clear()
  }
  return { engaged, engage, disengage, tick }
}

/** Decoration only: the range input keeps its value text, focus and hit target. */
export const SliderBubble = defineComponent({
  name: 'MavisSliderBubble',
  props: {
    active: Boolean,
    range: Boolean,
    position: { type: Number, required: true },
    text: { type: String, required: true },
  },
  setup(props) {
    const element = ref<HTMLElement>()
    const tilt = ref(0)
    let rest: ReturnType<typeof setTimeout> | undefined
    watch(
      () => props.position,
      (position, previous) => {
        if (!props.active) return
        tilt.value = Math.max(-14, Math.min(14, (previous - position) * 220))
        clearTimeout(rest)
        rest = setTimeout(() => {
          tilt.value = 0
        }, 140)
      },
    )
    onBeforeUnmount(() => clearTimeout(rest))
    useComponentPaint(
      element,
      () => ({
        scale: props.active ? 1 : 0.5,
        opacity: props.active ? 1 : 0,
        y: props.active ? 0 : 8,
        rotate: props.active ? tilt.value : 0,
      }),
      'feedback',
    )
    return () =>
      h(
        'span',
        {
          class: 'm-range-bubble-anchor',
          'aria-hidden': 'true',
          style: {
            insetInlineStart: props.range
              ? `${props.position * 100}%`
              : `calc(10px + (100% - 20px) * ${props.position})`,
          },
        },
        h(
          'span',
          { ref: element, class: props.range ? 'm-range-bubble' : 'm-slider-bubble' },
          props.text,
        ),
      )
  },
})

export function sliderTicks(steps: number, upper: number, lower = -1) {
  if (steps > 20) return null
  return h(
    'span',
    { key: 'ticks', class: lower < 0 ? 'm-slider-ticks' : 'm-range-ticks', 'aria-hidden': 'true' },
    Array.from({ length: steps + 1 }, (_, step) =>
      h('i', {
        'data-passed': step > lower && step < upper ? '' : undefined,
        'data-current': step === lower || step === upper ? '' : undefined,
      }),
    ),
  )
}
