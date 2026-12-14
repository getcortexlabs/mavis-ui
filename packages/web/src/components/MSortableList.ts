import { defineComponent, h, ref } from 'vue'
import { createSortableList, sortableScrollProps } from '@getcortexlabs/mavis-core/vue'
import { useScrollMotion } from '../scroll-motion.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout, reorder } from '../features/layout.js'

installMotionFeatures([layout, reorder])

const SortableScroll = defineComponent({
  name: 'MSortableScroll',
  props: sortableScrollProps,
  setup(props, { slots }) {
    const element = ref<HTMLElement>()
    useScrollMotion(
      element,
      () => props.source,
      () => true,
    )
    return () =>
      h(
        'div',
        {
          ref: element,
          dir: props.orientation === 'horizontal' ? props.direction : undefined,
          style: {
            height: `${props.height}px`,
            overflowX: props.orientation === 'horizontal' ? 'auto' : 'hidden',
            overflowY: props.orientation === 'horizontal' ? 'hidden' : 'auto',
            overscrollBehavior: 'contain',
          },
        },
        slots.default?.(),
      )
  },
})
export const MSortableList = createSortableList(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Scroll: SortableScroll,
    ListBody: MBox,
    input: (fresh) => ({
      onPointerdownCapture: (event: PointerEvent) => {
        if (
          event.isPrimary &&
          event.button === 0 &&
          event.target instanceof Element &&
          !event.target.closest('[data-sort-handle]')
        )
          fresh()
      },
    }),
  },
  'web',
)
