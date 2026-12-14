import { MIcon } from './MIcon.js'
import { createNotificationCenter } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MStack } from './MStack.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'

import { Host } from './advanced-host.js'
export const MNotificationCenter = createNotificationCenter(
  {
    Box: MBox,
    Button: MButton,
    Card: MCard,
    Column: MColumn,
    Host,
    Row: MRow,
    Stack: MStack,
    Text: MText,
    Icon: MIcon,
  },
  'web',
)
