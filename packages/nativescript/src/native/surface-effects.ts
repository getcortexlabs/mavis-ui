import { Color, Image, unsetValue, isIOS, isAndroid, type View } from '@nativescript/core'
import {
  particles,
  confetti,
  liquid,
  symbolEffect,
  followKeyboard,
  type EffectHandle,
} from '@rafaelaugusto/jolt'
import { blur } from '@rafaelaugusto/jolt/blur'
import { shape } from '@rafaelaugusto/jolt/shapes'
import type { MotionSurfaceEffectsAdapter } from '@getcortexlabs/mavis-core/experimental'
import { loadedMotionImage, nativeImageEffect } from './image-effects.js'

const glassOwners = new WeakSet<View>()

/** A Jolt effect handle: the app pauses and plays it, a cached screen suspends and resumes it. */
export function nativeEffect(handle: EffectHandle) {
  return {
    supported: isIOS || isAndroid,
    get paused() {
      return handle.paused
    },
    get suspended() {
      return handle.suspended
    },
    pause: () => handle.pause(),
    play: () => handle.play(),
    suspend: () => handle.suspend(),
    resume: () => handle.resume(),
    dispose: () => handle.dispose(),
  }
}

export function nativeSurfaceEffects(target: View): MotionSurfaceEffectsAdapter {
  return {
    particles: (options) => nativeEffect(particles(target, options)),
    confetti: (options) => nativeEffect(confetti(target, options)),
    blur: (options) => blur(target, options),
    glass(options) {
      if (glassOwners.has(target)) throw new Error('This surface already owns glass.')
      if (target.backgroundColor || target.backgroundImage)
        throw new TypeError(
          'Declare glass on an MBox without backgroundColor; the glass owns its background.',
        )
      const fallback = new Color(options?.fallbackColor ?? '#202638')
      if (fallback.a !== 255) throw new TypeError('Glass fallbackColor must be opaque.')
      if (options?.tint !== undefined && !Color.isValid(options.tint))
        throw new TypeError('Glass tint must be a valid colour.')
      target.backgroundColor = fallback
      glassOwners.add(target)
      let amount = options?.amount ?? 1,
        disposed = false
      return {
        animate(next) {
          amount = next
          return { finished: Promise.resolve(!disposed), stop() {} }
        },
        set(next) {
          amount = next
        },
        stop() {},
        snapshot: () => ({
          amount,
          appliedAmount: 0,
          backend: 'solid',
          reason: 'unsupported',
          attached: !disposed && target.isLoaded,
        }),
        dispose() {
          if (disposed) return
          disposed = true
          glassOwners.delete(target)
          if (target.backgroundColor === fallback)
            Reflect.set(target.style, 'backgroundColor', unsetValue)
        },
      }
    },
    shape: (options) => shape(target, options),
    liquid(options) {
      const effect = liquid(loadedMotionImage(target), options)
      return {
        supported: isIOS,
        pause: () => effect.pause(),
        resume: () => effect.resume(),
        dispose: () => effect.stop(),
      }
    },
    imageEffect: (name, options, live) => nativeImageEffect(target, name, options, live),
    symbolEffect: (name, options) =>
      target instanceof Image
        ? symbolEffect(target, name, options)
        : { finished: Promise.resolve(false), stop() {} },
    followKeyboard: (options) => ({ dispose: followKeyboard(target, options) }),
  }
}
