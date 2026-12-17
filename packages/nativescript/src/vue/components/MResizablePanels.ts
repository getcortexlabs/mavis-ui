import { useDivider } from '../divider.js'
import { computed, defineComponent, h, mergeProps, ref, watch } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { panelValue, positiveSize } from '@getcortexlabs/mavis-core'
import {
  resizablePanelsProps,
  useCompareHandle,
  usePartition,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useAnimatedNumber } from '../animated-number.js'
import { MColumn, MRow, MBox } from './layout.js'
import { MSlider } from './MSlider.js'
import { MButton } from './MButton.js'

export const MResizablePanels = defineComponent({
  name: 'MResizablePanels',
  inheritAttrs: false,
  props: resizablePanelsProps,
  emits: { 'update:modelValue': (_value: number) => true, resize: (_value: number) => true },
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const size = ref({ width: 0, height: 0 })
    const value = computed(() =>
      panelValue(props.modelValue, props.min, props.max, props.collapsible),
    )
    let remembered = Math.max(props.min, 40)
    const state = usePartition(
      () => value.value,
      () => ({
        min: props.collapsible ? 0 : props.min,
        max: props.max,
        step: props.step,
        disabled: props.disabled,
      }),
      (next) =>
        emit('update:modelValue', next === 0 && props.collapsible ? 0 : Math.max(props.min, next)),
    )
    const motion = useAnimatedNumber(
      () => value.value,
      () => state.dragging.value,
    )
    const vertical = () => props.orientation === 'vertical'
    const grip = useCompareHandle(() => state.dragging.value, vertical)
    const visual = (delta: number) => (!vertical() && props.direction === 'rtl' ? -delta : delta)
    function step(delta: number) {
      const before = value.value
      state.update(before + delta)
      grip.nudge(visual(Math.sign(delta)))
    }
    function finish(velocity = 0, released = value.value) {
      const projected = released + Math.min(7, Math.max(-7, velocity * 0.055))
      state.end()
      const closest = props.snap
        .filter((p) => Number.isFinite(p) && p >= props.min && p <= props.max)
        .sort((a, b) => Math.abs(a - projected) - Math.abs(b - projected))[0]
      if (
        closest !== undefined &&
        (Math.abs(closest - projected) <= 3 || Math.abs(closest - released) <= 3)
      ) {
        if (closest !== released) grip.nudge(visual(closest - released))
        emit('update:modelValue', closest)
      }
      emit(
        'resize',
        closest !== undefined &&
          (Math.abs(closest - projected) <= 3 || Math.abs(closest - released) <= 3)
          ? closest
          : released,
      )
    }
    function toggle() {
      if (props.disabled || !props.collapsible) return
      if (value.value) {
        remembered = value.value
        emit('update:modelValue', 0)
      } else emit('update:modelValue', Math.max(props.min, Math.min(props.max, remembered)))
    }
    watch(
      () => [props.orientation, props.direction],
      () => state.cancel(),
    )
    const divider = useDivider({
      ...state,
      disabled: () => props.disabled,
      gesture: () => props.gesture,
      end: finish,
      vertical,
      value: () => value.value,
      travel: () => visual(Math.max(0, (vertical() ? size.value.height : size.value.width) - 44)),
    })
    return () => {
      const ratio = Math.max(0, Math.min(100, motion.shown.value)),
        flipped = !vertical() && props.direction === 'rtl'
      const first = flipped ? 100 - ratio : ratio,
        last = flipped ? ratio : 100 - ratio
      const tracks = `${first}*,44,${last}*`
      return h(MColumn, mergeProps(attrs, { gap: 'sm' }), () => [
        h(
          'GridLayout',
          {
            onLoaded: motion.onLoaded,
            onUnloaded: motion.onUnloaded,
            height: positiveSize(props.height, 'height'),
            columns: vertical() ? '*' : tracks,
            rows: vertical() ? tracks : '*',
            clipToBounds: true,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: theme.value.colors.border,
            onLayoutChanged: (event: EventData) => {
              const next = (event.object as View).getActualSize()
              if (next.width !== size.value.width || next.height !== size.value.height) {
                state.cancel()
                size.value = next
              }
            },
          },
          [
            h(
              'ScrollView',
              {
                row: vertical() ? 0 : 0,
                col: flipped ? 2 : 0,
                visibility: value.value === 0 ? 'hidden' : 'visible',
                accessibilityLabel: props.primaryLabel,
              },
              [h(MColumn, {}, () => slots.primary?.())],
            ),
            h(
              'MavisDivider',
              {
                row: vertical() ? 1 : 0,
                col: vertical() ? 0 : 1,
                backgroundColor: theme.value.colors.elevated,
                accessibilityHidden: true,
                ...divider,
              },
              [
                h(MBox, {
                  motionSurface: grip.surface,
                  width: vertical() ? 28 : 4,
                  height: vertical() ? 4 : 28,
                  radius: 'full',
                  backgroundColor: state.dragging.value
                    ? theme.value.colors.primary
                    : theme.value.colors.muted,
                  horizontalAlignment: 'center',
                  verticalAlignment: 'middle',
                }),
              ],
            ),
            h(
              'ScrollView',
              {
                row: vertical() ? 2 : 0,
                col: vertical() ? 0 : flipped ? 0 : 2,
                accessibilityLabel: props.secondaryLabel,
              },
              [h(MColumn, {}, () => slots.secondary?.())],
            ),
          ],
        ),
        h(MSlider, {
          label: props.label,
          modelValue: value.value,
          min: props.collapsible ? 0 : props.min,
          max: props.max,
          step: props.step,
          disabled: props.disabled,
          'onUpdate:modelValue': state.update,
        }),
        h(MRow, { gap: 'sm' }, () => [
          h(MButton, {
            text: '−',
            variant: 'ghost',
            accessibilityLabel: `${props.primaryLabel}: −${props.step}%`,
            disabled: props.disabled || value.value <= props.min,
            onClick: () => step(-props.step),
          }),
          h(MButton, {
            text: '+',
            variant: 'ghost',
            accessibilityLabel: `${props.primaryLabel}: +${props.step}%`,
            disabled: props.disabled || value.value >= props.max,
            onClick: () => step(props.step),
          }),
          props.collapsible
            ? h(MButton, {
                text: value.value ? props.collapseLabel : props.expandLabel,
                variant: 'ghost',
                disabled: props.disabled,
                onClick: toggle,
              })
            : null,
        ]),
      ])
    }
  },
})
