import type { WebMotionFeature } from '../motion-features.js'
import { values } from './values.js'
import { decay, drag, haptics, pointer, sensors } from './input.js'
import { scroll, scrollHeader, viewport } from './scroll.js'
import { layout, reorder, sharedLayout } from './layout.js'
import { keyboard, physics } from './platform.js'
import { states, timeline } from './choreography.js'
import { diagnostics } from './diagnostics.js'
import { blur, glass, imageEffects, liquid, particles, shapes, symbolEffects } from './effects.js'
import { circular, gradient, loading } from './paint.js'
import { drawing, gradientText, text } from './glyphs.js'

export type { WebMotionFeature } from '../motion-features.js'
export {
  values,
  decay,
  drag,
  haptics,
  pointer,
  sensors,
  scroll,
  scrollHeader,
  viewport,
  layout,
  reorder,
  sharedLayout,
  keyboard,
  physics,
  diagnostics,
  states,
  timeline,
  blur,
  glass,
  imageEffects,
  liquid,
  particles,
  shapes,
  symbolEffects,
  circular,
  gradient,
  loading,
  drawing,
  gradientText,
  text,
}

/** Every Web motion feature: what `createMavis()` installs. */
export const allMotionFeatures: readonly WebMotionFeature[] = [
  values,
  decay,
  drag,
  haptics,
  pointer,
  sensors,
  scroll,
  scrollHeader,
  viewport,
  layout,
  reorder,
  sharedLayout,
  keyboard,
  physics,
  diagnostics,
  states,
  timeline,
  blur,
  glass,
  imageEffects,
  liquid,
  particles,
  shapes,
  symbolEffects,
  circular,
  gradient,
  loading,
  drawing,
  gradientText,
  text,
]
