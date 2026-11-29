import { RangeHalo } from './RangeHalo.js'
import {
  computed,
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  useId,
  ref,
  watch,
} from 'vue'
import { moveRange, rangeValue, sliderScale, type RangeValue } from '@getcortexlabs/mavis-core'
import { rangeSliderProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { useHydrationEdit } from '../hydration.js'
import { useComponentPaint } from '../component-motion.js'

/** Decoration only: each range input keeps its value text, focus and hit target. */
const RangeBubble = defineComponent({
  name: 'MavisRangeBubble',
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
    // The anchor follows the thumb; the bubble inside it is centered whatever its width.
    return () =>
      h(
        'span',
        {
          class: 'm-range-bubble-anchor',
          'aria-hidden': 'true',
          style: { left: `${props.position * 100}%` },
        },
        h('span', { ref: element, class: 'm-range-bubble' }, props.text),
      )
  },
})

/** The chosen interval thickens while a handle is held; the track below stays the reference. */
const RangeBand = defineComponent({
  name: 'MavisRangeBand',
  props: {
    active: Boolean,
    from: { type: Number, required: true },
    to: { type: Number, required: true },
  },
  setup(props) {
    const element = ref<HTMLElement>()
    useComponentPaint(
      element,
      () => ({ scaleY: props.active ? 1.75 : 1, opacity: props.active ? 1 : 0 }),
      'feedback',
    )
    return () =>
      h('span', {
        ref: element,
        class: 'm-range-band',
        'aria-hidden': 'true',
        style: { left: `${props.from * 100}%`, width: `${(props.to - props.from) * 100}%` },
      })
  },
})

export const MRangeSlider = defineComponent({
  name: 'MRangeSlider',
  inheritAttrs: false,
  props: rangeSliderProps,
  emits: { 'update:modelValue': (_value: RangeValue) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const id = `m-range-${useId()}`
    const active = ref<number | null>(null)
    // A handle is engaged while it is dragged or stepped, and lingers briefly after release.
    const engaged = ref<number | null>(null)
    let linger: ReturnType<typeof setTimeout> | undefined
    function engage(thumb: number) {
      clearTimeout(linger)
      engaged.value = thumb
    }
    function disengage(delay: number) {
      clearTimeout(linger)
      linger = setTimeout(() => {
        engaged.value = null
      }, delay)
    }
    onBeforeUnmount(() => clearTimeout(linger))
    watch(
      () => props.disabled || props.readonly,
      (blocked) => {
        if (blocked) {
          active.value = null
          clearTimeout(linger)
          engaged.value = null
        }
      },
    )
    const pair = computed(() => rangeValue(props.modelValue, props.min, props.max, props.step))
    const format = (value: number) => props.formatValue?.(value) ?? String(value)
    const pending = useHydrationEdit(
      (root) => {
        if (props.disabled || props.readonly) return
        const inputs = [...root.querySelectorAll<HTMLInputElement>('input[type="range"]')]
        if (inputs.length !== 2) return
        const scale = sliderScale(props.min, props.max, props.step)
        if (
          !inputs.every(
            (input, thumb) => Number(input.defaultValue) === scale.toNative(pair.value[thumb]!),
          )
        )
          return
        if (inputs.every((input) => input.value === input.defaultValue)) return
        const upper = scale.fromNative(inputs[1]!.valueAsNumber)
        const value: [number, number] = [
          Math.min(scale.fromNative(inputs[0]!.valueAsNumber), upper),
          upper,
        ]
        // Match the hydrated value attribute to the user's existing edit. Paint and
        // accessible values update together after the owner accepts the pair.
        inputs.forEach((input, thumb) => {
          input.defaultValue = String(scale.toNative(value[thumb]!))
        })
        return value
      },
      (value) => emit('update:modelValue', value),
    )
    return () => {
      const scale = sliderScale(props.min, props.max, props.step)
      const shown = pending() ?? pair.value
      const lower = scale.toNative(pair.value[0]),
        upper = scale.toNative(pair.value[1])
      return h(
        MColumn,
        mergeProps({ id: props.id, gap: 'sm' }, attrs, {
          class: 'm-range-slider',
          role: 'group',
          'aria-labelledby': id,
          style: {
            '--m-range-color': theme.value.colors.primary,
            '--m-range-track': theme.value.colors.border,
            '--m-range-surface': theme.value.colors.surface,
            '--m-range-on': theme.value.colors.onPrimary,
            '--m-range-from': `${(lower / scale.steps) * 100}%`,
            '--m-range-to': `${(upper / scale.steps) * 100}%`,
          },
        }),
        () => [
          h(MRow, { justify: 'between', gap: 'md', wrap: true }, () => [
            h(MText, { id, text: props.label, weight: '600' }),
            h(MText, {
              text: `${format(pair.value[0])} – ${format(pair.value[1])}`,
              tone: 'muted',
            }),
          ]),
          h('div', { class: 'm-range-track' }, [
            h(RangeBand, {
              key: 'band',
              active: engaged.value !== null,
              from: lower / scale.steps,
              to: upper / scale.steps,
            }),
            props.ticks && scale.steps <= 20
              ? h(
                  'span',
                  { key: 'ticks', class: 'm-range-ticks', 'aria-hidden': 'true' },
                  Array.from({ length: scale.steps + 1 }, (_, step) =>
                    h('i', {
                      'data-passed': step > lower && step < upper ? '' : undefined,
                      'data-current': step === lower || step === upper ? '' : undefined,
                    }),
                  ),
                )
              : null,
            ...([0, 1] as const).flatMap((thumb) => [
              h(RangeHalo, {
                key: `halo:${thumb}`,
                active: active.value === thumb && !props.disabled && !props.readonly,
                position: scale.toNative(pair.value[thumb]) / scale.steps,
              }),
              props.showValue
                ? h(RangeBubble, {
                    key: `bubble:${thumb}`,
                    active: engaged.value === thumb && !props.disabled && !props.readonly,
                    position: scale.toNative(pair.value[thumb]) / scale.steps,
                    text: format(pair.value[thumb]),
                  })
                : null,
              h('input', {
                key: thumb,
                'data-active':
                  engaged.value === thumb && !props.disabled && !props.readonly ? '' : undefined,
                onFocus: () => {
                  active.value = thumb
                },
                onBlur: () => {
                  if (active.value === thumb) active.value = null
                  if (engaged.value === thumb) disengage(0)
                },
                onPointerdown: () => {
                  active.value = thumb
                  if (!props.disabled && !props.readonly) engage(thumb)
                },
                onPointerup: () => {
                  active.value = null
                  disengage(450)
                },
                onPointercancel: () => {
                  active.value = null
                  disengage(0)
                },
                onKeyup: () => {
                  if (engaged.value === thumb) disengage(900)
                },
                type: 'range',
                min: 0,
                max: scale.steps,
                step: 1,
                value: scale.toNative(shown[thumb]),
                disabled: props.disabled,
                'aria-readonly': props.readonly || undefined,
                'aria-label': `${props.label}: ${thumb === 0 ? props.lowerLabel : props.upperLabel}`,
                'aria-valuemin': thumb === 0 ? props.min : pair.value[0],
                'aria-valuemax': thumb === 0 ? pair.value[1] : props.max,
                'aria-valuenow': pair.value[thumb],
                'aria-valuetext': format(pair.value[thumb]),
                style: { zIndex: thumb === 0 && lower === scale.steps ? 3 : thumb + 1 },
                onKeydown: (event: KeyboardEvent) => {
                  if (props.readonly) event.preventDefault()
                  else if (!props.disabled && event.key !== 'Tab') engage(thumb)
                },
                onInput: (event: Event) => {
                  const input = event.target as HTMLInputElement
                  const next = moveRange(
                    pair.value,
                    thumb,
                    scale.fromNative(input.valueAsNumber),
                    props.min,
                    props.max,
                    props.step,
                  )
                  if (!props.disabled && !props.readonly && next[thumb] !== pair.value[thumb])
                    emit('update:modelValue', next)
                  void nextTick(() => {
                    input.value = String(scale.toNative(pair.value[thumb]))
                  })
                },
              }),
            ]),
          ]),
        ],
      )
    }
  },
})
