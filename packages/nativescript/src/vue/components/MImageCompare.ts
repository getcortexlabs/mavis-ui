import { useDivider } from '../divider.js'
import { defineComponent, h, mergeProps, ref, watch } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { finiteRange, positiveSize } from '@getcortexlabs/mavis-core'
import {
  imageCompareProps,
  useCompareHandle,
  usePartition,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useAnimatedNumber } from '../animated-number.js'
import { useCompareHint } from '../compare-hint.js'
import { MColumn, MBox } from './layout.js'
import { MImage } from './MImage.js'
import { MText } from './MText.js'
import { MSlider } from './MSlider.js'

export const MImageCompare = defineComponent({
  name: 'MImageCompare',
  inheritAttrs: false,
  props: imageCompareProps,
  emits: { 'update:modelValue': (_value: number) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const width = ref(300)
    const state = usePartition(
      () => finiteRange(props.modelValue, 0, 100),
      () => ({ min: 0, max: 100, step: props.step, disabled: props.disabled }),
      (value) => emit('update:modelValue', value),
    )
    const motion = useAnimatedNumber(
      () => state.canonical.value,
      () => state.dragging.value,
    )
    function finish(velocity = 0) {
      state.end()
      const projected = state.canonical.value + Math.min(6, Math.max(-6, velocity * 0.04))
      if (Math.abs(projected - 50) <= 2) state.update(50)
    }

    watch(
      () => props.orientation,
      () => state.cancel(),
    )
    const handle = useCompareHandle(
      () => state.dragging.value,
      () => props.orientation === 'vertical',
    )
    const hint = useCompareHint()
    const loaded = new Set<string>()
    let hinted = false
    function loadedImage(side: string) {
      loaded.add(side)
      if (!props.hint || hinted || loaded.size < 2 || props.disabled || state.dragging.value) return
      hinted = true
      hint.play()
    }
    watch(
      () => [props.before, props.after],
      () => loaded.clear(),
    )
    watch(
      () => state.dragging.value || props.disabled,
      (busy) => {
        if (busy) hint.stop()
      },
    )
    const divider = useDivider({
      ...state,
      disabled: () => props.disabled,
      gesture: () => props.gesture,
      end: finish,
      vertical: () => props.orientation === 'vertical',
      value: () => state.canonical.value,
      travel: () =>
        props.orientation === 'vertical'
          ? width.value / positiveSize(props.aspectRatio, 'aspectRatio')
          : width.value,
    })
    return () => {
      const vertical = props.orientation === 'vertical',
        height = width.value / positiveSize(props.aspectRatio, 'aspectRatio'),
        ratio = finiteRange(motion.shown.value + hint.offset.value, 0, 100) / 100
      return h(MColumn, mergeProps(attrs, { gap: 'sm' }), () => [
        h(
          'GridLayout',
          {
            onLoaded: motion.onLoaded,
            onUnloaded: motion.onUnloaded,
            height,
            borderRadius: 16,
            clipToBounds: true,
            onLayoutChanged: (event: EventData) => {
              const next = (event.object as View).getActualSize().width
              if (next > 0 && next !== width.value) {
                state.cancel()
                width.value = next
              }
            },
          },
          [
            h(MImage, {
              src: props.after,
              alt: props.afterLabel,
              aspectRatio: props.aspectRatio,
              width: width.value,
              height,
              radius: 'none',
              onLoad: () => loadedImage('after'),
            }),
            h(
              'GridLayout',
              {
                width: vertical ? width.value : ratio * width.value,
                height: vertical ? ratio * height : height,
                horizontalAlignment: 'left',
                verticalAlignment: 'top',
                clipToBounds: true,
              },
              [
                h(MImage, {
                  src: props.before,
                  alt: props.beforeLabel,
                  aspectRatio: props.aspectRatio,
                  width: width.value,
                  height,
                  radius: 'none',
                  horizontalAlignment: 'left',
                  verticalAlignment: 'top',
                  onLoad: () => loadedImage('before'),
                }),
              ],
            ),
            h('AbsoluteLayout', { accessibilityHidden: true }, [
              h(MBox, {
                left: vertical ? 0 : width.value * ratio - 1,
                top: vertical ? height * ratio - 1 : 0,
                width: vertical ? width.value : 2,
                height: vertical ? 2 : height,
                backgroundColor: '#ffffff',
              }),
              h(
                MBox,
                {
                  left: (vertical ? width.value / 2 : width.value * ratio) - 22,
                  top: (vertical ? height * ratio : height / 2) - 22,
                  width: 44,
                  height: 44,
                  radius: 'full',
                  backgroundColor: theme.value.colors.surface,
                  motionSurface: handle.surface,
                },
                () =>
                  h(MText, {
                    text: vertical ? '↕' : '↔',
                    align: 'center',
                    variant: 'heading',
                    verticalAlignment: 'middle',
                  }),
              ),
            ]),
            h('MavisDivider', {
              accessibilityHidden: true,
              backgroundColor: '#00000000',
              ...divider,
            }),
            h(MText, {
              text: props.beforeLabel,
              variant: 'caption',
              padding: theme.value.space.sm,
              backgroundColor: theme.value.colors.surface,
              horizontalAlignment: 'left',
              verticalAlignment: 'top',
              margin: 12,
              isUserInteractionEnabled: false,
            }),
            h(MText, {
              text: props.afterLabel,
              variant: 'caption',
              padding: theme.value.space.sm,
              backgroundColor: theme.value.colors.surface,
              horizontalAlignment: 'right',
              verticalAlignment: vertical ? 'bottom' : 'top',
              margin: 12,
              isUserInteractionEnabled: false,
            }),
          ],
        ),
        h(MSlider, {
          label: props.label,
          modelValue: state.canonical.value,
          min: 0,
          max: 100,
          step: props.step,
          disabled: props.disabled,
          'onUpdate:modelValue': (value: number) => {
            hint.stop()
            state.update(value)
          },
        }),
      ])
    }
  },
})
