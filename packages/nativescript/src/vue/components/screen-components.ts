import { MotionHost } from './MotionHost.js'
import { reducedMotion } from '@rafaelaugusto/jolt'
import { defineComponent, h, mergeProps, registerElement } from 'nativescript-vue'
import { isIOS, type EventData, type View } from '@nativescript/core'
import { ScrollHeaderSurface } from '@rafaelaugusto/jolt'
import {
  createAnimatedText,
  createComposer,
  createEditorControls,
  createSpeedDial,
  createScrollComponents,
  scrollFrameHostProps,
} from '@getcortexlabs/mavis-core/vue'
import { useMotionRegion } from '../use-motion-region.js'
import { useScrollMotion } from '../use-scroll-motion.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { MInput } from './MInput.js'
import { MImage } from './MImage.js'
import { MAvatar } from './MAvatar.js'
import { MButton } from './MButton.js'
import { MChip } from './MChip.js'
import { useChromeGlass } from './ChromeGlass.js'
import { MGlassDialPopover, MPopover } from './MPopover.js'
import { MIcon } from './MIcon.js'
import { LoadingDecoration } from './LoadingDecoration.js'

registerElement('MavisRefreshFrame', () => ScrollHeaderSurface, { viewFlags: 4 })
const Clip = defineComponent({
  name: 'MScrollHeaderClip',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const loaded = ({ object }: EventData) => {
      // Core defaults clipToBounds to true, so assigning true can skip its native
      // setter. Enforce it once the UIView exists, independently of Jolt's header.
      if (isIOS) (object as View).nativeViewProtected.clipsToBounds = true
    }
    return () => h(MBox, mergeProps(attrs, { clipToBounds: true, onLoaded: loaded }), slots)
  },
})
const Frame = defineComponent({
  name: 'MScrollFrameHost',
  inheritAttrs: false,
  props: scrollFrameHostProps,
  setup(props, { attrs, slots }) {
    const motion = useMotionRegion(() => props.region)
    const scroll = useScrollMotion(() => props.source)
    return () =>
      h(
        'MavisRefreshFrame',
        mergeProps(attrs, motion, { height: props.height, clipToBounds: true }),
        [
          h(
            'ScrollView',
            { ...scroll, accessibilityLabel: props.label, iosOverflowSafeArea: false },
            [h('StackLayout', { paddingTop: 0 }, slots.default?.())],
          ),
          slots.overlay?.(),
        ],
      )
  },
})
const ui = {
  Box: MBox,
  Clip,
  Card: MCard,
  Column: MColumn,
  Row: MRow,
  Text: MText,
  Input: MInput,
  Button: MButton,
  Chip: MChip,
  Image: MImage,
  Popover: MPopover,
  Frame,
}
export const MAnimatedText = createAnimatedText(MText, MBox)
export const { MTagInput, MAvatarGroup, MSearchBar } = createEditorControls(
  { ...ui, Avatar: MAvatar, Host: MotionHost, reduced: () => reducedMotion() },
  'native',
)
export const MComposer = createComposer({ ...ui, reduced: () => reducedMotion() }, 'native')
export const MSpeedDial = createSpeedDial({
  ...ui,
  Icon: MIcon,
  GlassPopover: MGlassDialPopover,
  useGlass: useChromeGlass,
})
export const { MCollapsibleHeader, MRefreshControl } = createScrollComponents(
  {
    ...ui,
    Icon: MIcon,
    Loader: LoadingDecoration,
    reduced: () => reducedMotion(),
  },
  'native',
)
export { MPinInput } from './MPinInput.js'
