import { computed, defineComponent, h, mergeProps, ref, watch } from 'nativescript-vue'
import type { PanGestureEventData, View } from '@nativescript/core'
import { moveRange, rangeValue, sliderScale, type RangeValue } from '@getcortexlabs/mavis-core'
import { SliderBubble, stepTick, useTrack } from './slider-parts.js'
import { rangeSliderProps, useMavisTheme, useComponentState } from '@getcortexlabs/mavis-core/vue'
import { MColumn, MRow, MBox } from './layout.js'
import { MText } from './MText.js'
import { MNumberInput } from './configurator.js'

/** Large touch handles plus labelled native editors for precise and assistive input. */
export const MRangeSlider = defineComponent({
  name: 'MRangeSlider',
  inheritAttrs: false,
  props: rangeSliderProps,
  emits: { 'update:modelValue': (_value: RangeValue) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const track = useTrack(24)
    const scale = computed(() => sliderScale(props.min, props.max, props.step))
    const pair = computed(() => rangeValue(props.modelValue, props.min, props.max, props.step))
    const active = ref<number | null>(null)
    const index = (thumb: 0 | 1) => scale.value.toNative(pair.value[thumb])
    const position = (thumb: 0 | 1) => track.position(index(thumb) / scale.value.steps)
    const handles = ([0, 1] as const).map((thumb) =>
      useComponentState(
        () => ({
          x: position(thumb),
          scale: active.value === thumb ? 1.12 : 1,
        }),
        'feedback',
      ),
    )
    const halos = [0, 1].map((index) =>
      useComponentState(
        () => ({
          opacity: active.value === index ? 0.18 : 0,
          scale: active.value === index ? 1 : 0.65,
        }),
        'feedback',
      ),
    )
    // The chosen interval thickens while a handle is held.
    const band = useComponentState(
      () => ({
        x: (position(0) + position(1) - track.travel.value) / 2,
        scaleX: (index(1) - index(0)) / scale.value.steps,
        scaleY: active.value === null ? 1 : 1.75,
      }),
      'feedback',
    )
    watch(
      () => props.disabled || props.readonly,
      (blocked) => {
        if (blocked) {
          active.value = null
        }
      },
    )
    let origin = 0,
      last = 0
    // A pan may report dozens of samples inside one step. Only a new step reaches Vue.
    function pan(thumb: 0 | 1, event: PanGestureEventData) {
      if (props.disabled || props.readonly || !track.travel.value) return
      if (event.state === 1 && active.value === null) {
        active.value = thumb
        origin = last = index(thumb)
      } else if (active.value === thumb) {
        if (event.state === 2) {
          const delta = ((track.rtl.value ? -1 : 1) * event.deltaX) / track.travel.value
          const target = Math.round(origin + delta * scale.value.steps)
          const step =
            thumb === 0
              ? Math.max(0, Math.min(index(1), target))
              : Math.min(scale.value.steps, Math.max(index(0), target))
          if (step === last) return
          last = step
          if (step !== index(thumb)) {
            stepTick(props.hapticOnStep, event.object as View)
            update(thumb, scale.value.fromNative(step))
          }
        }
        if (event.state === 3 || event.state === 4) active.value = null
      }
    }
    const format = (value: number) => props.formatValue?.(value) ?? String(value)
    function update(thumb: 0 | 1, value: number | null) {
      if (value === null || props.disabled || props.readonly) return
      const next = moveRange(pair.value, thumb, value, props.min, props.max, props.step)
      if (next[thumb] !== pair.value[thumb]) emit('update:modelValue', next)
    }
    return () => {
      const travel = track.travel.value
      return h(MColumn, mergeProps({ id: props.id, gap: 'sm' }, attrs), () => [
        h(MRow, { justify: 'between', gap: 'md', wrap: true }, () => [
          h(MText, { text: props.label, weight: '600' }),
          h(MText, { text: `${format(pair.value[0])} – ${format(pair.value[1])}`, tone: 'muted' }),
        ]),
        props.showValue
          ? h(
              'GridLayout',
              {},
              ([0, 1] as const).map((thumb) =>
                h(SliderBubble, {
                  key: thumb,
                  text: format(pair.value[thumb]),
                  width: track.width.value,
                  center: 24 + position(thumb),
                  active: active.value === thumb,
                }),
              ),
            )
          : null,
        h(
          'AbsoluteLayout',
          {
            height: 56,
            onLayoutChanged: track.measure,
          },
          [
            h('StackLayout', {
              left: 24,
              top: 25,
              width: travel,
              height: 6,
              borderRadius: 3,
              backgroundColor: theme.value.colors.border,
              accessibilityHidden: true,
            }),
            h(MBox, {
              left: 24,
              top: 25,
              width: travel,
              height: 6,
              radius: 'full',
              motionSurface: band,
              backgroundColor: theme.value.colors.primary,
              accessibilityHidden: true,
            }),
            ...(props.ticks ? track.ticks(scale.value.steps, index(0), index(1), 26.5) : []),
            ...([0, 1] as const).map((thumb) =>
              h(
                MBox,
                {
                  key: thumb,
                  left: 0,
                  motionSurface: handles[thumb],
                  top: 4,
                  width: 48,
                  height: 48,
                  accessibilityHidden: true,
                  onPan: (event: PanGestureEventData) => pan(thumb, event),
                },
                () => [
                  h(MBox, {
                    motionSurface: halos[thumb],
                    width: 42,
                    height: 42,
                    radius: 'full',
                    backgroundColor: theme.value.colors.primary,
                    horizontalAlignment: 'center',
                    verticalAlignment: 'middle',
                    accessibilityHidden: true,
                  }),
                  h(MBox, {
                    width: 26,
                    height: 26,
                    radius: 'full',
                    backgroundColor: theme.value.colors.primary,
                    horizontalAlignment: 'center',
                    verticalAlignment: 'middle',
                  }),
                ],
              ),
            ),
          ],
        ),
        h(MColumn, { gap: 'md' }, () =>
          ([0, 1] as const).map((thumb) =>
            h(MNumberInput, {
              label: thumb === 0 ? props.lowerLabel : props.upperLabel,
              modelValue: pair.value[thumb],
              min: thumb === 0 ? props.min : pair.value[0],
              max: thumb === 0 ? pair.value[1] : props.max,
              step: props.step,
              disabled: props.disabled,
              readonly: props.readonly,
              'onUpdate:modelValue': (value: number | null) => update(thumb, value),
            }),
          ),
        ),
      ])
    }
  },
})
