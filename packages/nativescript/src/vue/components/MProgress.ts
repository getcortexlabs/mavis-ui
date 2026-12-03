import { defineComponent, h, mergeProps, onBeforeUnmount, ref } from 'nativescript-vue'
import { Application, type EventData, type View } from '@nativescript/core'
import { reducedMotion } from '@rafaelaugusto/jolt'
import {
  progressProps,
  useMavisTheme,
  useMotionLoop,
  useProgressCompletion,
  useProgressFill,
} from '@getcortexlabs/mavis-core/vue'
import {
  progressSizes,
  progressMotion,
  progressState,
  progressLoop,
  checkProgressLabels,
} from '@getcortexlabs/mavis-core'
import { useNativeViewAttrs } from '../accessibility.js'
import { useMotionEnvironment } from '../use-motion-environment.js'
import { MBox } from './layout.js'

export const MProgress = defineComponent({
  name: 'MProgress',
  inheritAttrs: false,
  props: progressProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const fillState = useProgressFill(() => progressState(props.value, props.max).ratio)
    const completion = useProgressCompletion(
      () => !props.indeterminate && progressState(props.value, props.max).ratio >= 1,
      {
        celebrate: () => props.celebrate,
        allowed: () => !Application.suspended && !reducedMotion(),
        colors: () => {
          const { colors } = theme.value
          return [colors[props.tone], colors.primary, colors.accent, colors.warning]
        },
      },
    )
    const nativeAttrs = useNativeViewAttrs(props)
    const environment = useMotionEnvironment()
    const width = ref(0)
    // The busy segment is the loop every renderer shares, in track DIPs.
    const travel = useMotionLoop(
      () => props.indeterminate && !environment.state.reduced && width.value > 0,
      () => progressLoop(width.value),
      () => environment.state.paused,
    )
    let track: View | undefined
    function measure() {
      const measured = track?.getActualSize().width ?? 0
      width.value = Number.isFinite(measured) ? measured : 0
    }
    function release() {
      track?.off('layoutChanged', measure)
      track = undefined
    }
    onBeforeUnmount(release)
    return () => {
      checkProgressLabels(props.label, props.indeterminateLabel)
      const reading = progressState(props.value, props.max)
      const fraction = props.indeterminate ? progressMotion.segment : reading.ratio
      return h(
        MBox,
        mergeProps(
          {
            width: props.width,
            height: progressSizes[props.size],
            grow: props.grow,
            shrink: props.shrink,
            radius: 'full',
            backgroundColor: theme.value.colors.border,
            motionSurface: completion,
          },
          attrs,
          nativeAttrs(),
          {
            accessible: true,
            accessibilityRole: 'progressBar',
            accessibilityLabel: props.label,
            accessibilityValue: props.indeterminate ? props.indeterminateLabel : reading.text,
            clipToBounds: true,
            onLoaded: [
              environment.handlers.onLoaded,
              (event: EventData) => {
                release()
                track = event.object as View
                track.on('layoutChanged', measure)
                measure()
              },
            ],
            onUnloaded: [environment.handlers.onUnloaded, release],
          },
        ),
        {
          default: () =>
            h(MBox, {
              key: props.indeterminate ? 'travel' : 'value',
              width: props.indeterminate ? `${fraction * 100}%` : '100%',
              originX: 0,
              motionSurface: props.indeterminate ? travel : fillState,
              height: progressSizes[props.size],
              radius: 'full',
              horizontalAlignment: 'left',
              backgroundColor: theme.value.colors[props.tone],
              accessible: false,
              accessibilityHidden: true,
              isUserInteractionEnabled: false,
            }),
        },
      )
    }
  },
})
