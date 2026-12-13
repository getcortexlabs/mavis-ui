import { MotionHost } from './MotionHost.js'
import { prefersReducedMotion } from '../reduced-reading.js'
import { defineComponent, h, mergeProps, ref } from 'vue'
import {
  createAnimatedText,
  createComposer,
  createEditorControls,
  createSpeedDial,
  createScrollComponents,
  scrollFrameHostProps,
} from '@getcortexlabs/mavis-core/vue'
import { useMotionRegion } from '../motion-region.js'
import { useScrollMotion } from '../scroll-motion.js'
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
import { installMotionFeatures } from '../motion-features.js'
import { gradientText, text } from '../features/glyphs.js'
import { layout } from '../features/layout.js'
import { keyboard } from '../features/platform.js'
import { scroll, scrollHeader } from '../features/scroll.js'

installMotionFeatures([gradientText, keyboard, layout, scroll, scrollHeader, text])

const Frame = defineComponent({
  name: 'MScrollFrameHost',
  inheritAttrs: false,
  props: scrollFrameHostProps,
  setup(props, { attrs, slots }) {
    const motion = useMotionRegion(() => props.region)
    const scroll = ref<HTMLElement>()
    useScrollMotion(
      scroll,
      () => props.source,
      () => true,
    )
    return () =>
      h(
        'div',
        mergeProps(attrs, motion, {
          class: 'm-scroll-frame',
          style: {
            position: 'relative',
            height: `${props.height}px`,
            minWidth: 0,
            overflow: 'hidden',
            isolation: 'isolate',
          },
        }),
        [
          h(
            'div',
            {
              ref: scroll,
              role: 'region',
              'aria-label': props.label,
              tabindex: 0,
              class: 'm-scroll-frame-content',
              style: {
                height: '100%',
                overflowY: 'auto',
                overscrollBehaviorY: 'contain',
                display: 'flex',
                flexDirection: 'column',
              },
            },
            [h(MColumn, {}, { default: () => slots.default?.() })],
          ),
          slots.overlay?.(),
        ],
      )
  },
})
const ui = {
  Box: MBox,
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
  { ...ui, Avatar: MAvatar, Host: MotionHost, reduced: prefersReducedMotion },
  'web',
)
export const MComposer = createComposer({ ...ui, reduced: prefersReducedMotion }, 'web')
export const MSpeedDial = createSpeedDial({
  ...ui,
  Icon: MIcon,
  GlassPopover: MGlassDialPopover,
  useGlass: useChromeGlass,
})
export const { MCollapsibleHeader, MRefreshControl } = createScrollComponents(
  { ...ui, Icon: MIcon, Loader: LoadingDecoration, reduced: prefersReducedMotion },
  'web',
)
export { MPinInput } from './MPinInput.js'
