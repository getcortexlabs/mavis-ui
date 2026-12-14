import { ChromeGlass, useChromeGlass } from './ChromeGlass.js'
import { createNavigationControls } from '@getcortexlabs/mavis-core/vue'
import { MRow, MColumn, MBox } from './layout.js'
import { MButton } from './MButton.js'
import { MText } from './MText.js'
import { MBadge } from './MBadge.js'
import { MIcon } from './MIcon.js'
import { installMotionFeatures } from '../motion-features.js'
import { sharedLayout } from '../features/layout.js'
import { scroll } from '../features/scroll.js'

installMotionFeatures([scroll, sharedLayout])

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
  'web',
)
export { MMenu } from './MMenu.js'
