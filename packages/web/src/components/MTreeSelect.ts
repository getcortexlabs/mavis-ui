import { webMotionPreference } from '../reduced-motion.js'
import { MIcon } from './MIcon.js'
import { createTreeSelect } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MInput } from './MInput.js'
import { MCheckbox } from './MCheckbox.js'
import { MPopover } from './MPopover.js'

import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

export const MTreeSelect = createTreeSelect(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Button: MButton,
    Checkbox: MCheckbox,
    Input: MInput,
    Popover: MPopover,
    Text: MText,
    Icon: MIcon,
    reduced: webMotionPreference,
  },
  'web',
)
