import { Label, Image, Device, isIOS, isAndroid, type View } from '@nativescript/core'
import { nativeEffect, nativeSurfaceEffects } from './surface-effects.js'
import { nativeGlyphEffects } from './glyph-effects.js'
import {
  gradient,
  shimmer,
  loader,
  reveal,
  conceal,
  animateText,
  rollTo,
  type DerivedValue,
  type DerivedColor,
} from '@rafaelaugusto/jolt'
import {
  mapGradientBindings,
  type MotionVisualAdapter,
  type MotionGlyphAdapter,
  type MotionCircular,
  type MotionPlayback,
} from '@getcortexlabs/mavis-core/experimental'

const circles = new WeakMap<View, { dispose(): void }>()
export function nativeVisualEffects(
  target: View,
  sources: WeakMap<object, DerivedValue>,
  colors: WeakMap<object, DerivedColor>,
  plainText: () => boolean,
): MotionVisualAdapter & MotionGlyphAdapter {
  const text = () => {
    if (!plainText() || !(target instanceof Label) || target.formattedText)
      throw new TypeError(
        'Declare a motionSurface on MText with an explicit text prop; rich/slotted text is unsupported.',
      )
    return target
  }
  return {
    ...nativeSurfaceEffects(target),
    ...nativeGlyphEffects(target, text),
    supports: (effect) => {
      if (effect === 'text' || effect === 'textGradient') return plainText()
      if (effect === 'drawing') return isIOS || isAndroid
      if (effect === 'symbol')
        return isIOS && target instanceof Image && Boolean(target.ios?.image?.symbolImage)
      if (effect === 'image') return target instanceof Image
      if (effect === 'liquid') return isIOS && target instanceof Image
      if (effect === 'glass') return false
      if (effect === 'blur')
        return (
          isIOS ||
          (isAndroid &&
            Number(Device.sdkVersion) >= 31 &&
            !!target.android?.isHardwareAccelerated())
        )
      if (effect === 'shadow') {
        // Android draws CSS shadows from a cached shape and elevation is a different model.
        const shadows = (target as View & { boxShadow?: unknown }).boxShadow
        return isIOS && Array.isArray(shadows) && shadows.length === 1 && !shadows[0]?.inset
      }
      if (
        [
          'gradient',
          'particles',
          'confetti',
          'shape',
          'keyboard',
          'shimmer',
          'loader',
          'circular',
        ].includes(effect)
      )
        return isIOS || isAndroid
      return isIOS
    },
    gradient(options) {
      const paint = gradient(target, options)
      return {
        type: paint.type,
        get suspended() {
          return paint.suspended
        },
        animate: (values, options) => paint.animate(values, options),
        set: (values) => paint.set(values),
        stop: () => paint.stop(),
        suspend: () => paint.suspend(),
        resume: () => paint.resume(),
        bind(values) {
          const dispose = paint.bind(
            mapGradientBindings(
              values,
              (value) => sources.get(value)!,
              (value) => colors.get(value)!,
            ),
          )
          return { dispose }
        },
        dispose: () => paint.remove(),
      }
    },
    shimmer: (options) => nativeEffect(shimmer(target, options)),
    loader: (options) => nativeEffect(loader(target, options)),
    animateText(options) {
      const label = text()
      const playback = animateText(label, options)
      // UIKit temporarily clears the UILabel while Jolt displays its word layers.
      // Restore intrinsic sizing after UIKit restores the canonical text.
      if (isIOS)
        void playback.finished.then(() => {
          if (label.isLoaded) label.requestLayout()
        })
      return playback
    },
    rollTo: (value, options) => rollTo(text(), value, options),
    circular() {
      circles.get(target)?.dispose()
      let hidden: boolean, interactive: boolean
      const visibility = target.visibility
      let active: MotionPlayback | undefined,
        locked = false,
        generation = 0,
        disposed = false
      let writtenVisibility: View['visibility'] | undefined
      const focused = (view: View): boolean => {
        if (isAndroid) return Boolean(view.android?.hasFocus())
        if (view.ios?.isFirstResponder) return true
        let found = false
        view.eachChildView((child) => {
          found = focused(child)
          return !found
        })
        return found
      }
      const unlock = () => {
        if (!locked) return
        locked = false
        if (target.accessibilityHidden) target.accessibilityHidden = hidden
        if (!target.isUserInteractionEnabled) target.isUserInteractionEnabled = interactive
      }
      const run = (open: boolean, options: Parameters<MotionCircular['reveal']>[0] = {}) => {
        if (disposed) throw new Error('The circular control was disposed or replaced.')
        if (!open && focused(target))
          throw new Error('Move focus outside the circular surface before conceal().')
        const handle = open
          ? reveal(target, { from: options.origin, duration: options.duration })
          : conceal(target, { to: options.origin, duration: options.duration })
        const token = ++generation
        active = handle
        writtenVisibility = target.visibility
        if (open) unlock()
        else {
          if (!locked) {
            hidden = target.accessibilityHidden
            interactive = target.isUserInteractionEnabled
          }
          locked = true
          target.accessibilityHidden = true
          target.isUserInteractionEnabled = false
        }
        void handle.finished.then((completed) => {
          if (token !== generation || disposed) return
          active = undefined
          if (completed) writtenVisibility = target.visibility
          if (!completed && target.visibility !== 'hidden') unlock()
        })
        return handle
      }
      const control = {
        supported: isIOS || isAndroid,
        reveal: (options?: Parameters<MotionCircular['reveal']>[0]) => run(true, options),
        conceal: (options?: Parameters<MotionCircular['conceal']>[0]) => run(false, options),
        dispose() {
          if (disposed) return
          disposed = true
          generation++
          active?.stop()
          unlock()
          if (circles.get(target) === control) {
            circles.delete(target)
            if (writtenVisibility !== undefined && target.visibility === writtenVisibility)
              target.visibility = visibility
          }
        },
      }
      circles.set(target, control)
      return control
    },
  }
}
