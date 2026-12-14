import { replaceMotionSymbol } from '@getcortexlabs/mavis-core/experimental'
import { installMotionFeatures } from '../motion-features.js'
import { symbolEffects } from '../features/effects.js'
import { registerIconReplacement } from './icon-driver.js'

// Full installations are ready synchronously. A standalone glyph only needs this for a surface.
export function prepareIconReplacement() {
  installMotionFeatures([symbolEffects])
  registerIconReplacement(
    (surface, options) => replaceMotionSymbol(surface, options),
    symbolEffects,
  )
}
