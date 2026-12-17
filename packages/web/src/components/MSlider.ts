import { defineComponent, h, mergeProps } from 'vue'
import {
  useButtonAction,
  sliderProps,
  useMavisTheme,
  sliderEmits,
} from '@getcortexlabs/mavis-core/vue'
import { fontFamily, sliderScale } from '@getcortexlabs/mavis-core'
import { webAttrs } from '../style.js'
import { useHydrationEdit } from '../hydration.js'
import { SliderBubble, useSliderFeedback, sliderTicks } from './slider-feedback.js'

export const MSlider = defineComponent({
  name: 'MSlider',
  inheritAttrs: false,
  props: sliderProps,
  emits: sliderEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const { engaged, engage, disengage, tick } = useSliderFeedback(props)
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
          'data-active': engaged.value !== null && !props.disabled ? '' : undefined,
          style: [
            {
              fontFamily: fontFamily(typography.body.fontFamily, 'web'),
              '--m-focus': colors.primary,
              '--m-slider-color': colors.primary,
              '--m-slider-track': colors.muted,
              '--m-slider-surface': colors.surface,
              '--m-slider-on': colors.onPrimary,
              '--m-slider-progress': index / scale.steps,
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
                onPointerdown: () => engage(0),
                onPointerup: () => disengage(450),
                onPointercancel: () => disengage(0),
                onKeydown: () => engage(0),
                onKeyup: () => disengage(900),
                onBlur: () => disengage(0),
                onInput: (event: Event) => {
                  if (props.disabled) return
                  const input = event.target as HTMLInputElement
                  const next = scale.fromNative(input.valueAsNumber)
                  if (next !== value) {
                    tick(input)
                    emit('update:modelValue', next)
                  }
                },
              },
            ),
          ),
          props.ticks ? sliderTicks(scale.steps, index) : null,
          props.showValue
            ? h(SliderBubble, {
                active: engaged.value !== null && !props.disabled,
                position: index / scale.steps,
                text,
              })
            : null,
        ],
      )
    }
  },
})
