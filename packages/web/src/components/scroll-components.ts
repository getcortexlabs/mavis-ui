import { webMotionPreference } from '../reduced-motion.js'
import { defineComponent, h, mergeProps, ref } from 'vue'
import { createScrollComponents, scrollFrameHostProps } from '@getcortexlabs/mavis-core/vue'
import { useMotionRegion } from '../motion-region.js'
import { useScrollMotion } from '../scroll-motion.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MImage } from './MImage.js'
import { MButton } from './MButton.js'
import { MIcon } from './MIcon.js'
import { LoadingDecoration } from './LoadingDecoration.js'
import { installMotionFeatures } from '../motion-features.js'
import { scroll, scrollHeader } from '../features/scroll.js'

installMotionFeatures([scroll, scrollHeader])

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
export const { MCollapsibleHeader, MRefreshControl } = createScrollComponents(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Image: MImage,
    Frame,
    Icon: MIcon,
    Loader: LoadingDecoration,
    reduced: webMotionPreference,
  },
  'web',
)
