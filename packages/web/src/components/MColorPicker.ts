import { createColorPicker } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MInput } from './MInput.js'
import { MButton } from './MButton.js'
import { MSlider } from './MSlider.js'
import { installMotionFeatures } from '../motion-features.js'
import { gradient } from '../features/paint.js'

installMotionFeatures([gradient])

export const MColorPicker = createColorPicker(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Input: MInput,
    Slider: MSlider,
  },
  'web',
)
