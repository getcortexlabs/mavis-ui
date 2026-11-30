import {
  defineComponent,
  h,
  markRaw,
  mergeProps,
  onScopeDispose,
  watch,
  type Component,
} from '@vue/runtime-core'
import {
  createMotionSurface,
  type MotionPlayback,
  type MotionTextGradient,
} from '../experimental.js'
import { animatedTextProps } from './screen-component-props.js'
import { useMomentSurface } from './feedback-motion.js'
import { useMavisTheme } from './theme.js'
import { withinTextMotionBudget } from './text-motion-budget.js'

/** The line's landing: a soft lift once the last word or letter is in place. */
function landing(pressScale: number) {
  return { scale: [1, 1 + (1 - pressScale) * 1.4, 1] }
}

export function createAnimatedText(Text: Component, Box?: Component) {
  return defineComponent({
    name: 'MAnimatedText',
    inheritAttrs: false,
    props: animatedTextProps,
    setup(props, { attrs, expose }) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      const land = useMomentSurface()
      let playback: MotionPlayback | undefined
      let paint: MotionTextGradient | undefined
      let generation = 0
      let entering = false
      const unpaint = () => {
        paint?.dispose()
        paint = undefined
      }
      // The entrance owns the glyphs while it runs; the gradient takes over once it lands.
      const repaint = (sweep: boolean) => {
        unpaint()
        if (!props.gradient || !surface.available || !props.text) return
        paint = surface.gradientText(props.gradient)
        if (sweep && props.animated && props.gradient.sheen)
          paint.play({ type: 'tween', duration: props.duration * 2, ease: 'easeInOut' })
      }
      const validate = () => {
        if (
          !Number.isFinite(props.duration) ||
          props.duration <= 0 ||
          !Number.isFinite(props.stagger) ||
          props.stagger < 0 ||
          !Number.isFinite(props.distance) ||
          !Number.isFinite(props.delay) ||
          props.delay < 0 ||
          !['word', 'letter'].includes(props.by) ||
          (props.gradient !== undefined &&
            (!Array.isArray(props.gradient.colors) || props.gradient.colors.length < 2))
        )
          throw new RangeError(
            'MAnimatedText requires a positive duration, nonnegative stagger and delay, finite distance and at least two gradient colors.',
          )
      }
      function play() {
        validate()
        const token = ++generation
        entering = false
        playback?.stop()
        unpaint()
        if (!surface.available || !props.text) return
        if (!props.animated || !withinTextMotionBudget(props.text)) {
          repaint(false)
          return
        }
        playback = surface.animateText({
          by: props.by,
          duration: props.duration,
          stagger: props.stagger,
          y: props.distance,
          ...(props.delay ? { delay: props.delay } : {}),
        })
        entering = true
        void playback.finished.then((completed) => {
          if (token !== generation) return
          entering = false
          repaint(completed)
        })
        if (props.settle && Box)
          void playback.finished.then((completed) => {
            if (!completed || token !== generation || !props.animated) return
            const motion = theme.value.motion
            land.animate(landing(motion.pressScale), {
              type: 'tween',
              duration: motion.releaseDuration * 0.9,
              ease: 'easeOut',
            })
          })
      }
      onScopeDispose(
        surface.use(() => {
          if (props.appear) play()
          else repaint(false)
          return () => {
            generation++
            playback?.stop()
            playback = undefined
            paint = undefined
          }
        }),
      )
      watch(() => [props.text, props.replayKey, props.by, props.animated], play, { flush: 'post' })
      watch(
        () => props.gradient,
        () => {
          if (!entering && surface.available) repaint(false)
        },
        { deep: true, flush: 'post' },
      )
      watch(
        () => [props.variant, theme.value.typography],
        () => paint?.refresh(),
        { flush: 'post' },
      )
      onScopeDispose(() => {
        generation++
        playback?.stop()
        unpaint()
      })
      expose({ replay: play })
      return () => {
        validate()
        const text = h(
          Text,
          mergeProps(attrs, {
            id: props.id,
            text: props.text,
            variant: props.variant,
            tone: props.tone,
            motionSurface: surface,
          }),
        )
        return props.settle && Box ? h(Box, { motionSurface: land.surface }, () => text) : text
      }
    },
  })
}
