import { createAnimatedText } from '@getcortexlabs/mavis-core/vue'
import { MBox } from './layout.js'
import { MText } from './MText.js'
import { installMotionFeatures } from '../motion-features.js'
import { gradientText, text } from '../features/glyphs.js'

installMotionFeatures([gradientText, text])

export const MAnimatedText = createAnimatedText(MText, MBox)
