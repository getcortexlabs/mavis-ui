import {
  defineComponent,
  h,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import {
  progressProps,
  useMavisTheme,
  useMotionLoop,
  useProgressCompletion,
} from '@getcortexlabs/mavis-core/vue'
import {
  progressSizes,
  progressMotion,
  progressState,
  progressLoop,
  progressFollow,
  checkProgressLabels,
} from '@getcortexlabs/mavis-core'
import { useConnectedMotion } from '../connected-motion.js'
import { useMotionContext } from '../motion-context.js'
import { useMotionAllowed, useMotionEnvironment } from '../motion-environment.js'
import { useMotionSurface } from '../use-motion-surface.js'
import { MBox } from './layout.js'
import { installMotionFeatures } from '../motion-features.js'
import { particles } from '../features/effects.js'

installMotionFeatures([particles])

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
        },
      })
  },
})

/** The busy segment: the shared endless loop, scaled from its leading edge, in track pixels. */
const IndeterminateFill = defineComponent({
  props: { color: String },
  setup(props) {
    const element = shallowRef<HTMLElement>()
    const width = ref(0)
    const environment = useMotionEnvironment(element)
    const travel = useMotionLoop(
      () => !environment.reduced && width.value > 0,
      () => progressLoop(width.value),
      () => environment.paused,
    )
    const motion = useMotionSurface(() => travel)
    let observer: ResizeObserver | undefined
    onMounted(() => {
      const track = element.value?.parentElement
      if (!track) return
      const measure = () => {
        width.value = track.clientWidth
      }
      observer = new ResizeObserver(measure)
      observer.observe(track)
      measure()
    })
    onBeforeUnmount(() => observer?.disconnect())
    return () =>
      h('div', {
        ...motion,
        ref: element,
        class: 'm-progress-fill',
        'aria-hidden': 'true',
        style: {
          width: `${progressMotion.segment * 100}%`,
          height: '100%',
          borderRadius: 'inherit',
          backgroundColor: props.color,
          transformOrigin: '0px 0px',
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
    return () => {
      checkProgressLabels(props.label, props.indeterminateLabel)
      const reading = progressState(props.value, props.max)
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
            style: { overflow: 'hidden' },
          },
        ),
        {
          default: () =>
            !props.indeterminate
              ? h(DeterminateFill, { ratio: reading.ratio, color: theme.value.colors[props.tone] })
              : h(IndeterminateFill, { color: theme.value.colors[props.tone] }),
        },
      )
    }
  },
})
