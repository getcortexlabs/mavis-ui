import { defineComponent, h, mergeProps, onBeforeUnmount, ref, watch } from 'vue'
import {
  useButtonAction,
  sliderProps,
  useMavisTheme,
  sliderEmits,
} from '@getcortexlabs/mavis-core/vue'
import { fontFamily, sliderScale } from '@getcortexlabs/mavis-core'
import { webAttrs } from '../style.js'
import { useHydrationEdit } from '../hydration.js'
import { useComponentPaint } from '../component-motion.js'

/** Decoration only: the range input keeps its value text, focus and hit target. */
const SliderBubble = defineComponent({
  name: 'MavisSliderBubble',
  props: {
    active: Boolean,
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
          ref: element,
          class: 'm-slider-bubble',
          'aria-hidden': 'true',
          style: { left: `calc(10px + (100% - 20px) * ${props.position})` },
        },
        props.text,
      )
  },
})

export const MSlider = defineComponent({
  name: 'MSlider',
  inheritAttrs: false,
  props: sliderProps,
  emits: sliderEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const active = ref(false)
    let linger: ReturnType<typeof setTimeout> | undefined
    function engage() {
      clearTimeout(linger)
      active.value = true
    }
    function disengage(delay: number) {
      clearTimeout(linger)
      linger = setTimeout(() => {
        active.value = false
      }, delay)
    }
    onBeforeUnmount(() => clearTimeout(linger))
    const hydrationEdit = useHydrationEdit(
      (root) => {
        const input = root.querySelector<HTMLInputElement>('.m-slider')
        const scale = sliderScale(props.min, props.max, props.step)
        if (
          input &&
          !props.disabled &&
          Number(input.defaultValue) === scale.toNative(props.modelValue) &&
          input.value !== input.defaultValue
        ) {
          input.defaultValue = input.value
          return input.valueAsNumber
        }
      },
      (index) =>
        emit('update:modelValue', sliderScale(props.min, props.max, props.step).fromNative(index)),
    )
    return () => {
      const scale = sliderScale(props.min, props.max, props.step)
      const index = scale.toNative(props.modelValue)
      const value = scale.fromNative(index)
      const text = props.formatValue?.(value) ?? String(value)
      const { colors, typography } = theme.value
      const { class: className, style, ...rest } = attrs
      return h(
        'span',
        {
          class: ['m-slider-field', className],
          'data-active': active.value && !props.disabled ? '' : undefined,
          style: [
            {
              fontFamily: fontFamily(typography.body.fontFamily, 'web'),
              '--m-focus': colors.primary,
              '--m-slider-color': colors.primary,
              '--m-slider-track': colors.muted,
              '--m-slider-surface': colors.surface,
              '--m-slider-on': colors.onPrimary,
              '--m-slider-progress': `${(index / scale.steps) * 100}%`,
            },
            style as never,
          ],
        },
        [
          h(
            'input',
            mergeProps(
              {
                class: 'm-slider',
                style: { accentColor: colors.primary },
              },
              webAttrs({ ...rest, id: props.id, accessibilityHidden: props.accessibilityHidden }),
              {
                type: 'range',
                min: 0,
                max: scale.steps,
                step: 1,
                value: hydrationEdit() ?? index,
                disabled: props.disabled,
                'aria-label': props.label,
                'aria-valuemin': props.min,
                'aria-valuemax': props.max,
                'aria-valuenow': value,
                'aria-valuetext': text,
                onPointerdown: engage,
                onPointerup: () => disengage(450),
                onPointercancel: () => disengage(0),
                onKeydown: engage,
                onKeyup: () => disengage(900),
                onBlur: () => disengage(0),
                onInput: (event: Event) => {
                  if (props.disabled) return
                  const input = event.target as HTMLInputElement
                  const next = scale.fromNative(input.valueAsNumber)
                  if (next !== value) emit('update:modelValue', next)
                },
              },
            ),
          ),
          props.ticks && scale.steps <= 20
            ? h(
                'span',
                { class: 'm-slider-ticks', 'aria-hidden': 'true' },
                Array.from({ length: scale.steps + 1 }, (_, step) =>
                  h('i', {
                    'data-passed': step < index ? '' : undefined,
                    'data-current': step === index ? '' : undefined,
                  }),
                ),
              )
            : null,
          props.showValue
            ? h(SliderBubble, {
                active: active.value && !props.disabled,
                position: index / scale.steps,
                text,
              })
            : null,
        ],
      )
    }
  },
})
