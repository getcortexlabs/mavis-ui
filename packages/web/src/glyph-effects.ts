import type { WebRuntime, WebMotionScope } from '@rafaelaugusto/jolt/web'
import type { MotionGlyphAdapter } from '@getcortexlabs/mavis-core/experimental'
import { onDetachedRevive } from './detached-effects.js'
import { gradientText } from '@rafaelaugusto/jolt/web/effects'
import { drawBatch } from '@rafaelaugusto/jolt/web/shapes'

export function webGlyphEffects(
  owner: WebRuntime | WebMotionScope,
  target: HTMLElement,
  text: () => HTMLElement,
): MotionGlyphAdapter {
  return {
    gradientText(options) {
      let paint = gradientText(owner, text(), options)
      let held = false,
        ended = false
      const rebuild = () => {
        if (ended || !paint.disposed || !target.isConnected) return false
        paint = gradientText(owner, text(), options)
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
    drawing(options) {
      const drawing = drawBatch(owner, target, options)
      return {
        get suspended() {
          return drawing.suspended
        },
        set: (values) => drawing.set(values),
        update: (items) => drawing.update(items),
        snapshot() {
          const { items, styles, attached } = drawing.snapshot()
          return { items, styles, attached }
        },
        suspend: () => drawing.suspend(),
        resume: () => drawing.resume(),
        dispose: () => drawing.dispose(),
      }
    },
  }
}
