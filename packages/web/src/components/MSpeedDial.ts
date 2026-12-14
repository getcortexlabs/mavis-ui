import { createSpeedDial } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn } from './layout.js'
import { MButton } from './MButton.js'
import { useChromeGlass } from './ChromeGlass.js'
import { MGlassDialPopover, MPopover } from './MPopover.js'
import { MIcon } from './MIcon.js'

export const MSpeedDial = createSpeedDial({
  Popover: MPopover,
  Column: MColumn,
  Box: MBox,
  Button: MButton,
  Icon: MIcon,
  GlassPopover: MGlassDialPopover,
  useGlass: useChromeGlass,
})
