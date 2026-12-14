import { createDiscoveryControls } from '@getcortexlabs/mavis-core/vue'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MIcon } from './MIcon.js'
import { MSlider } from './MSlider.js'
import { DateCalendar } from './DateCalendar.js'

export const { MCalendar, MRating } = createDiscoveryControls(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Icon: MIcon,
    Slider: MSlider,
    Calendar: DateCalendar,
  },
  'web',
)
