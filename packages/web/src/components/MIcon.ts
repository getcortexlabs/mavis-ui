import { replaceMotionSymbol } from '@getcortexlabs/mavis-core/experimental'
import { createIconGlyph } from './IconGlyph.js'
import { installMotionFeatures } from '../motion-features.js'
import { symbolEffects } from '../features/effects.js'

installMotionFeatures([symbolEffects])

export const MIcon = /* @__PURE__ */ createIconGlyph((surface, options) =>
  replaceMotionSymbol(surface, options),
)
