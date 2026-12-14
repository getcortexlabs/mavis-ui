import { blur as webBlur } from '@rafaelaugusto/jolt/web/blur'
import {
  confetti,
  liquid as webLiquid,
  particles as webParticles,
  symbolEffect,
} from '@rafaelaugusto/jolt/web/effects'
import { glass as webGlass } from '@rafaelaugusto/jolt/web/glass'
import { shape } from '@rafaelaugusto/jolt/web/shapes'
import { loadedMotionImage, webImageEffect } from '../image-effects.js'
import type { WebMotionFeature } from '../motion-features.js'

/** Particle fields and confetti bursts drawn over a surface. */
export const particles: WebMotionFeature = {
  name: 'particles',
  surface: ({ target, owner }) => ({
    particles(options) {
      const effect = webParticles(owner, target, options)
      return { supported: effect.snapshot().backend !== 'none', dispose: () => effect.dispose() }
    },
    confetti(options) {
      const effect = confetti(owner, target, options)
      return { supported: effect.snapshot().backend !== 'none', dispose: () => effect.dispose() }
    },
  }),
}

/** An animated blur of the surface. */
export const blur: WebMotionFeature = {
  name: 'blur',
  surface: ({ target, owner }) => ({
    blur: (options) => webBlur(owner, target, options),
  }),
}

/** A frosted background behind the surface. */
export const glass: WebMotionFeature = {
  name: 'glass',
  surface: ({ target, owner }) => ({
    glass(options) {
      if (target.style.backgroundColor || target.style.backgroundImage)
        throw new TypeError(
          'Declare glass on an MBox without backgroundColor; the glass owns its background.',
        )
      return webGlass(owner, target, options)
    },
  }),
}

/** A vector shape that morphs and fills inside the surface. */
export const shapes: WebMotionFeature = {
  name: 'shapes',
  surface: ({ target, owner }) => ({
    shape: (options) => shape(owner, target, options),
  }),
}

/** A rippling distortion of an MImage. */
export const liquid: WebMotionFeature = {
  name: 'liquid',
  surface: ({ target, owner }) => ({
    liquid(options) {
      const effect = webLiquid(owner, loadedMotionImage(target), options)
      return {
        supported: effect.diagnostics.backend !== 'none',
        pause: () => effect.pause(),
        resume: () => effect.play(),
        dispose: () => effect.dispose(),
      }
    },
  }),
}

/** Pixel transitions of an MImage. */
export const imageEffects: WebMotionFeature = {
  name: 'imageEffects',
  surface: ({ target, owner }) => ({
    imageEffect: (name, options, live) => webImageEffect(owner, target, name, options, live),
  }),
}

/** Bounces, pulses and wiggles of an icon. */
export const symbolEffects: WebMotionFeature = {
  name: 'symbolEffects',
  surface: ({ target, owner }) => ({
    // Keep WAAPI symbol effects separate from the application surface's transform
    // and geometry observer, even when a delayed replacement starts before first paint.
    symbolEffect: (name, options) =>
      symbolEffect(
        owner,
        target.querySelector<HTMLElement>(':scope > [data-mavis-symbol]') ?? target,
        name,
        options,
      ),
  }),
}
