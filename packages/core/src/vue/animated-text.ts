import {
  defineComponent,
  h,
  markRaw,
  mergeProps,
  onScopeDispose,
  watch,
  type Component,
} from '@vue/runtime-core'
import { createMotionSurface, type MotionPlayback } from '../experimental.js'
import { animatedTextProps } from './screen-component-props.js'
import { useMomentSurface } from './feedback-motion.js'
import { useMavisTheme } from './theme.js'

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
      let generation = 0
      const validate = () => {
        if (
          !Number.isFinite(props.duration) ||
          props.duration <= 0 ||
          !Number.isFinite(props.stagger) ||
          props.stagger < 0 ||
          !Number.isFinite(props.distance) ||
          !Number.isFinite(props.delay) ||
          props.delay < 0 ||
          !['word', 'letter'].includes(props.by)
        )
          throw new RangeError(
            'MAnimatedText requires a positive duration, nonnegative stagger and delay, and finite distance.',
          )
      }
      function play() {
        validate()
        const token = ++generation
        playback?.stop()
        if (!surface.available || !props.animated || !props.text) return
        playback = surface.animateText({
          by: props.by,
          duration: props.duration,
          stagger: props.stagger,
          y: props.distance,
          ...(props.delay ? { delay: props.delay } : {}),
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
          return () => {
            generation++
            playback?.stop()
            playback = undefined
          }
        }),
      )
      watch(() => [props.text, props.replayKey, props.by, props.animated], play, { flush: 'post' })
      onScopeDispose(() => {
        generation++
        playback?.stop()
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
