import { createSwipeActions } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MMenu } from './navigation.js'
import { installMotionFeatures } from '../motion-features.js'
import { drag } from '../features/input.js'

installMotionFeatures([drag])

export const MSwipeActions = createSwipeActions(
  { Box: MBox, Column: MColumn, Row: MRow, Text: MText, Button: MButton, Menu: MMenu },
  'web',
)
