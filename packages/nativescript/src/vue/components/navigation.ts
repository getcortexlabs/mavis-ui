import { ChromeGlass, useChromeGlass } from './ChromeGlass.js'
import { createMenu, createNavigationControls } from '@getcortexlabs/mavis-core/vue'
import { MPopover } from './MPopover.js'
import { MRow, MColumn, MBox } from './layout.js'
import { MButton } from './MButton.js'
import { MText } from './MText.js'
import { MBadge } from './MBadge.js'
import { MIcon } from './MIcon.js'
import { MSeparator } from './MSeparator.js'
import { MenuItemMotion } from './MenuItemMotion.js'
import { reducedMotion } from '@rafaelaugusto/jolt'

export const { MAppBar, MTabBar } = createNavigationControls(
  {
    Glass: ChromeGlass,
    useGlass: useChromeGlass,
    Box: MBox,
    Row: MRow,
    Column: MColumn,
    Text: MText,
    Button: MButton,
    Badge: MBadge,
    Icon: MIcon,
  },
  'native',
)
export const MMenu = createMenu({
  Popover: MPopover,
  Column: MColumn,
  Text: MText,
  Button: MButton,
  Separator: MSeparator,
  Item: MenuItemMotion,
  reduced: () => reducedMotion(),
})
