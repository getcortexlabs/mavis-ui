import type { Label, View } from '@nativescript/core'
import { gradientText } from '@rafaelaugusto/jolt'
import { drawBatch } from '@rafaelaugusto/jolt/shapes'
import type { MotionGlyphAdapter } from '@getcortexlabs/mavis-core/experimental'

export function nativeGlyphEffects(target: View, text: () => Label): MotionGlyphAdapter {
  return {
    gradientText(options) {
      const paint = gradientText(text(), options)
      return {
        supported: true,
        get suspended() {
          return paint.suspended
        },
        play: (timing) => paint.play(timing),
        stop: () => paint.stop(),
        suspend: () => paint.suspend(),
        resume: () => paint.resume(),
        refresh: () => paint.refresh(),
        dispose: () => paint.dispose(),
      }
    },
    drawing(options) {
      const drawing = drawBatch(target, options)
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
