import { createNumberFlow } from '@getcortexlabs/mavis-core/vue'
import { MRow } from './layout.js'
import { MText } from './MText.js'
import { MIcon } from './MIcon.js'
import { installMotionFeatures } from '../motion-features.js'
import { text } from '../features/glyphs.js'

installMotionFeatures([text])

export const MNumberFlow = createNumberFlow(MText, 'web', undefined, { Row: MRow, Icon: MIcon })
