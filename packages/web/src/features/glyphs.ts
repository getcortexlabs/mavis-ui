import { gradientText as webGradientText } from '@rafaelaugusto/jolt/web/effects'
import { drawBatch } from '@rafaelaugusto/jolt/web/shapes'
import { animateText, rollTo } from '@rafaelaugusto/jolt/web/text'
import { onDetachedRevive } from '../detached-effects.js'
import type { WebMotionFeature } from '../motion-features.js'

/** Letters and digits of an MText that enter or roll to a new value. */
export const text: WebMotionFeature = {
  name: 'text',
  surface: (motion) => ({
    animateText: (options) => animateText(motion.owner, motion.text(), options),
    rollTo: (value, options) => rollTo(motion.owner, motion.text(), value, options),
  }),
}

/** A gradient clipped to the glyphs of an MText. */
export const gradientText: WebMotionFeature = {
  name: 'gradientText',
  surface: ({ target, owner, text }) => ({
    gradientText(options) {
      let paint = webGradientText(owner, text(), options)
      let held = false,
        ended = false
      const rebuild = () => {
        if (ended || !paint.disposed || !target.isConnected) return false
        paint = webGradientText(owner, text(), options)
        return true
      }
      const forget = onDetachedRevive(target, () => {
        if (rebuild() && held) paint.suspend()
      })
      return {
        // Forced colors and browsers without text clipping keep ordinary, readable text.
        get supported() {
          return paint.snapshot().backend === 'css-text-clip'
        },
        get suspended() {
          return held
        },
        play: (timing) => paint.play(timing),
        stop: () => paint.stop(),
        suspend: () => {
          held = true
          paint.suspend()
        },
        resume: () => {
          held = false
          if (!rebuild()) paint.resume()
        },
        refresh: () => paint.refresh(),
        dispose: () => {
          ended = true
          forget()
          paint.dispose()
        },
      }
    },
  }),
}

/** Strokes and fills a surface draws from a batch of paths. */
export const drawing: WebMotionFeature = {
  name: 'drawing',
  surface: ({ target, owner }) => ({
    drawing(options) {
      const batch = drawBatch(owner, target, options)
      return {
        get suspended() {
          return batch.suspended
        },
        set: (values) => batch.set(values),
        update: (items) => batch.update(items),
        snapshot() {
          const { items, styles, attached } = batch.snapshot()
          return { items, styles, attached }
        },
        suspend: () => batch.suspend(),
        resume: () => batch.resume(),
        dispose: () => batch.dispose(),
      }
    },
  }),
}
