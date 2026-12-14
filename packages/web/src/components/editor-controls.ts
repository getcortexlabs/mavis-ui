import { MotionHost } from './MotionHost.js'
import { webMotionPreference } from '../reduced-motion.js'
import { createEditorControls } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MInput } from './MInput.js'
import { MAvatar } from './MAvatar.js'
import { MButton } from './MButton.js'
import { MChip } from './MChip.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

export const { MTagInput, MAvatarGroup, MSearchBar } = createEditorControls(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Input: MInput,
    Chip: MChip,
    Button: MButton,
    Avatar: MAvatar,
    Host: MotionHost,
    reduced: webMotionPreference,
  },
  'web',
)
