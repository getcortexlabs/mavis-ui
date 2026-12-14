import { webMotionPreference } from '../reduced-motion.js'
import { createComposer } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { MInput } from './MInput.js'
import { MButton } from './MButton.js'
import { MChip } from './MChip.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'
import { keyboard } from '../features/platform.js'

installMotionFeatures([keyboard, layout])

export const MComposer = createComposer(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Input: MInput,
    Chip: MChip,
    Card: MCard,
    reduced: webMotionPreference,
  },
  'web',
)
