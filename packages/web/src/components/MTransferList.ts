import { placement } from '../placement.js'
import { createTransferList } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { webMotionPreference } from '../reduced-motion.js'
import { MStack } from './MStack.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { MInput } from './MInput.js'
import { MButton } from './MButton.js'
import { MCheckbox } from './MCheckbox.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

export const MTransferList = createTransferList(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Card: MCard,
    Checkbox: MCheckbox,
    Input: MInput,
    Stack: MStack,
    ...placement,
    reduced: webMotionPreference,
  },
  'web',
)
