import type { WebRuntime, WebMotionScope } from '@rafaelaugusto/jolt/web'
import type { MotionSurfaceEffectsAdapter } from '@getcortexlabs/mavis-core/experimental'
import { loadedMotionImage, webImageEffect } from './image-effects.js'
import { blur as webBlur } from '@rafaelaugusto/jolt/web/blur'
import {
  confetti,
  liquid,
  particles,
  symbolEffect as webSymbolEffect,
} from '@rafaelaugusto/jolt/web/effects'
import { glass } from '@rafaelaugusto/jolt/web/glass'
import { followKeyboard as webFollowKeyboard } from '@rafaelaugusto/jolt/web/keyboard'
import { shape as webShape } from '@rafaelaugusto/jolt/web/shapes'

const glassOwner =
  'Declare glass on an MBox without backgroundColor; the glass owns its background.'

export function webSurfaceEffects(
  owner: WebRuntime | WebMotionScope,
  target: HTMLElement,
): MotionSurfaceEffectsAdapter {
  return {
    particles(options) {
      const effect = particles(owner, target, options)
      return { supported: effect.snapshot().backend !== 'none', dispose: () => effect.dispose() }
    },
    confetti(options) {
      const effect = confetti(owner, target, options)
      return { supported: effect.snapshot().backend !== 'none', dispose: () => effect.dispose() }
    },
    blur: (options) => webBlur(owner, target, options),
    glass(options) {
      if (target.style.backgroundColor || target.style.backgroundImage)
        throw new TypeError(glassOwner)
      return glass(owner, target, options)
    },
    shape: (options) => webShape(owner, target, options),
    liquid(options) {
      const effect = liquid(owner, loadedMotionImage(target), options)
      return {
        supported: effect.diagnostics.backend !== 'none',
        pause: () => effect.pause(),
        resume: () => effect.play(),
        dispose: () => effect.dispose(),
      }
    },
    imageEffect: (name, options, live) => webImageEffect(owner, target, name, options, live),
    symbolEffect: (name, options) => webSymbolEffect(owner, target, name, options),
    followKeyboard: (options) => webFollowKeyboard(owner, target, options),
  }
}
