import { defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { progressProps, useMavisTheme, useProgressCompletion } from '@getcortexlabs/mavis-core/vue'
import {
  progressSizes,
  progressMotion,
  progressState,
  progressTravel,
  progressFollow,
  checkProgressLabels,
} from '@getcortexlabs/mavis-core'
import { useConnectedMotion } from '../connected-motion.js'
import { useMotionContext } from '../motion-context.js'
import { useMotionAllowed } from '../motion-environment.js'
import { MBox } from './layout.js'

const DeterminateFill = defineComponent({
  props: { ratio: { type: Number, required: true }, color: String },
  setup(props) {
    const element = ref<HTMLElement>()
    const { theme } = useMavisTheme()
    const scale = () => ({ scaleX: Math.max(0.0001, props.ratio) })
    useConnectedMotion(element, useMotionContext(), (runtime, target) => {
      let playback = runtime.animate(target, scale(), { duration: 0 })
      const geometry = runtime.observeGeometry(target)
      const off = watch(
        () => props.ratio,
        () => {
          playback = runtime.animate(target, scale(), progressFollow(theme.value))
        },
        { flush: 'post' },
      )
      return () => {
        off()
        playback.stop()
        runtime.release(target)
        geometry.dispose()
      }
    })
    return () =>
      h('div', {
        ref: element,
        class: 'm-progress-fill',
        'aria-hidden': 'true',
        style: {
          width: '100%',
          height: '100%',
          backgroundColor: props.color,
          borderRadius: 'inherit',
          transformOrigin: '0px 0px',
          animation: 'none',
        },
      })
  },
})

export const MProgress = defineComponent({
  name: 'MProgress',
  inheritAttrs: false,
  props: progressProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const hidden = ref(false)
    const allowed = useMotionAllowed()
    const completion = useProgressCompletion(
      () => !props.indeterminate && progressState(props.value, props.max).ratio >= 1,
      {
        celebrate: () => props.celebrate,
        allowed,
        colors: () => {
          const { colors } = theme.value
          return [colors[props.tone], colors.primary, colors.accent, colors.warning]
        },
      },
    )
    function visibility() {
      hidden.value = document.hidden
    }
    onMounted(() => {
      if (typeof document === 'undefined') return
      visibility()
      document.addEventListener('visibilitychange', visibility)
    })
    onBeforeUnmount(() => {
      if (typeof document !== 'undefined')
        document.removeEventListener('visibilitychange', visibility)
    })
    const percent = (fraction: number) => `${(fraction / progressMotion.segment) * 100}%`
    return () => {
      checkProgressLabels(props.label, props.indeterminateLabel)
      const reading = progressState(props.value, props.max)
      const travel = progressTravel()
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
          {
            id: props.id,
            accessibilityHidden: props.accessibilityHidden,
            class: 'm-progress',
            role: 'progressbar',
            'aria-label': props.label,
            'aria-valuemin': 0,
            'aria-valuemax': props.max,
            'aria-valuenow': props.indeterminate ? undefined : reading.value,
            'aria-valuetext': props.indeterminate ? props.indeterminateLabel : reading.text,
            'data-indeterminate': props.indeterminate,
            style: {
              '--m-progress-duration': `${progressMotion.duration}ms`,
              '--m-progress-travel': percent(travel.end),
              '--m-progress-middle': percent(travel.middle),
              '--m-progress-rest': percent(travel.rest),
              '--m-progress-squash': progressMotion.squash,
              '--m-progress-stretch': progressMotion.stretch,
              overflow: 'hidden',
            },
          },
        ),
        {
          default: () =>
            !props.indeterminate
              ? h(DeterminateFill, { ratio: reading.ratio, color: theme.value.colors[props.tone] })
              : h('div', {
                  class: 'm-progress-fill',
                  'aria-hidden': 'true',
                  style: {
                    width: `${progressMotion.segment * 100}%`,
                    height: '100%',
                    borderRadius: 'inherit',
                    backgroundColor: theme.value.colors[props.tone],
                    transformOrigin: '0 50%',
                    animationPlayState: hidden.value ? 'paused' : 'running',
                  },
                }),
        },
      )
    }
  },
})
