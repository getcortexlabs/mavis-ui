import { createTreeView } from '@getcortexlabs/mavis-core/vue'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MIcon } from './MIcon.js'
import { MReveal } from './MReveal.js'
import { webMotionPreference } from '../reduced-motion.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

export const MTreeView = createTreeView(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Icon: MIcon,
    Reveal: MReveal,
    reduced: webMotionPreference,
    focus: (id) => document.getElementById(id)?.focus(),
    containsFocus: (id) => !!document.getElementById(id)?.contains(document.activeElement),
  },
  'web',
)
