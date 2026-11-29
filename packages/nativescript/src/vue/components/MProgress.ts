import { defineComponent, h, mergeProps, onBeforeUnmount, watch } from 'nativescript-vue'
import { Application, type EventData, type View } from '@nativescript/core'
import { reducedMotion } from '@rafaelaugusto/jolt'
import {
  progressProps,
  useMavisTheme,
  useProgressCompletion,
  useProgressFill,
} from '@getcortexlabs/mavis-core/vue'
import {
  progressSizes,
  progressMotion,
  progressState,
  checkProgressLabels,
} from '@getcortexlabs/mavis-core'
import { attachProgressMotion } from '../../native/progress'
import { useNativeViewAttrs } from '../accessibility.js'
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
    let track: View | undefined
    let fill: View | undefined
    let motion: ReturnType<typeof attachProgressMotion> | undefined
    function connect() {
      if (track && fill && !motion) motion = attachProgressMotion(track, fill, props.indeterminate)
    }
    function release() {
      motion?.dispose()
      motion = undefined
    }
    watch(
      () => props.indeterminate,
      (value) => motion?.update(value),
      { flush: 'post' },
    )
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
            onLoaded: (event: EventData) => {
              track = event.object as View
              connect()
            },
            onUnloaded: () => {
              release()
              track = undefined
            },
          },
        ),
        {
          default: () =>
            h(MBox, {
              key: props.indeterminate ? 'travel' : 'value',
              width: props.indeterminate ? `${fraction * 100}%` : '100%',
              originX: 0,
              motionSurface: props.indeterminate ? undefined : fillState,
              height: progressSizes[props.size],
              radius: 'full',
              horizontalAlignment: 'left',
              backgroundColor: theme.value.colors[props.tone],
              accessible: false,
              accessibilityHidden: true,
              isUserInteractionEnabled: false,
              onLoaded: (event: EventData) => {
                fill = event.object as View
                connect()
              },
              onUnloaded: () => {
                release()
                fill = undefined
              },
            }),
        },
      )
    }
  },
})
