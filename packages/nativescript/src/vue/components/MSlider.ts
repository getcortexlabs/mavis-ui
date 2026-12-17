import {
  defineComponent,
  h,
  mergeProps,
  registerElement,
  ref,
  onBeforeUnmount,
  watch,
} from 'nativescript-vue'
import {
  useButtonAction,
  sliderProps,
  useMavisTheme,
  sliderEmits,
} from '@getcortexlabs/mavis-core/vue'
import { sliderScale } from '@getcortexlabs/mavis-core'
import {
  isAndroid,
  type EventData,
  type PropertyChangeData,
  type TouchGestureEventData,
  type View,
} from '@nativescript/core'
import { SliderBubble, useTrack, stepTick } from './slider-parts.js'
import { MavisSlider } from '../../native/slider'
import { useNativeViewAttrs } from '../accessibility.js'

registerElement('MavisSlider', () => MavisSlider)

export const MSlider = defineComponent({
  name: 'MSlider',
  inheritAttrs: false,
  props: sliderProps,
  emits: sliderEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const nativeAttrs = useNativeViewAttrs(props)
    const inset = isAndroid ? 16 : 14
    const track = useTrack(inset)
    const held = ref(false)
    const moving = ref(false)
    let timer: ReturnType<typeof setTimeout> | undefined
    let control: View | undefined
    let observing = false
    function observe(view: View | undefined) {
      if (observing) control?.off('touch', touch)
      clearTimeout(timer)
      held.value = moving.value = false
      control = view
      observing = !!view && props.showValue && !props.disabled
      if (observing) view?.on('touch', touch)
    }
    onBeforeUnmount(() => observe(undefined))
    watch([() => props.disabled, () => props.showValue], () => observe(control))
    function touch(data: EventData) {
      const event = data as TouchGestureEventData
      if (event.action === 'down') held.value = true
      if (event.action === 'up' || event.action === 'cancel') held.value = false
    }
    return () => {
      const scale = sliderScale(props.min, props.max, props.step)
      const index = scale.toNative(props.modelValue)
      const value = scale.fromNative(index)
      const text = props.formatValue?.(value) ?? String(value)
      const slider = h(
        'MavisSlider',
        mergeProps(
          {
            style: {
              color: theme.value.colors.primary,
              backgroundColor: theme.value.colors.muted,
              minHeight: isAndroid ? 48 : 44,
              flexShrink: 0,
              margin: 0,
            },
          },
          attrs,
          nativeAttrs(),
          {
            id: props.id,
            minValue: isAndroid ? 0 : props.min,
            maxValue: isAndroid ? scale.steps : props.max,
            value: isAndroid ? index : value,
            ...(isAndroid
              ? {
                  semanticRange: {
                    min: props.min,
                    max: props.max,
                    step: props.step,
                    value,
                    label: props.label,
                    text,
                  },
                }
              : {}),
            isEnabled: !props.disabled,
            accessible: true,
            accessibilityRole: 'adjustable',
            accessibilityState: props.disabled ? 'disabled' : '',
            accessibilityLabel: props.label,
            accessibilityValue: text,
            onLoaded: (event: EventData) => observe(event.object as View),
            onUnloaded: (event: EventData) => {
              if (event.object === control) observe(undefined)
            },
            accessibilityStep: isAndroid ? 1 : props.step,
            onValueChange: (event: PropertyChangeData) => {
              if (props.disabled) return
              const raw = Number(event.value)
              const next = scale.fromNative(isAndroid ? raw : scale.toNative(raw))
              if (next === value) return
              stepTick(props.hapticOnStep, event.object as View)
              if (props.showValue) {
                moving.value = true
                clearTimeout(timer)
                timer = setTimeout(() => {
                  moving.value = false
                }, 450)
              }
              emit('update:modelValue', next)
            },
          },
        ),
      )
      if (!props.showValue && !props.ticks) return slider
      return h('GridLayout', { rows: 'auto,auto', onLayoutChanged: track.measure }, [
        props.showValue
          ? h(SliderBubble, {
              text,
              width: track.width.value,
              center:
                inset +
                track.position(
                  isAndroid ? index / scale.steps : (value - props.min) / (props.max - props.min),
                ),
              active: held.value || moving.value,
            })
          : null,
        h('GridLayout', { row: 1 }, [
          slider,
          props.ticks && scale.steps <= 20
            ? h(
                'AbsoluteLayout',
                {
                  accessibilityHidden: true,
                  isUserInteractionEnabled: false,
                  height: 8,
                  verticalAlignment: 'bottom',
                },
                track.ticks(scale.steps, -1, index, 0),
              )
            : null,
        ]),
      ])
    }
  },
})
