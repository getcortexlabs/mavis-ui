import {
  defineComponent,
  h,
  mergeProps,
  onMounted,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  ref,
} from 'vue'
import { createMarquee, marqueeHostProps } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { useMotionContext } from '../motion-context.js'
import { followReducedMotion } from '../reduced-motion.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { MIcon } from './MIcon.js'
import { MImage } from './MImage.js'
import { MButton } from './MButton.js'
import { gradient } from '../features/paint.js'

const edgeFade = 'linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)'
const MarqueeHost = defineComponent({
  inheritAttrs: false,
  props: marqueeHostProps,
  emits: ['environment'],
  setup(props, { attrs, slots, emit }) {
    const root = ref<HTMLElement>()
    const context = useMotionContext()
    let follow: ReturnType<typeof followReducedMotion> | undefined,
      resize: ResizeObserver | undefined,
      intersection: IntersectionObserver | undefined
    let hovered = false,
      focused = false,
      visible = true,
      attached = false
    const update = () =>
      emit('environment', {
        reduced: follow?.reduced ?? true,
        paused: !attached || document.hidden || hovered || focused || !visible,
        width: root.value?.clientWidth ?? 0,
      })
    function attach() {
      if (attached || !root.value) return
      attached = true
      follow = followReducedMotion(context, root.value.ownerDocument, update)
      resize = new ResizeObserver(update)
      resize.observe(root.value)
      intersection = new IntersectionObserver(([entry]) => {
        visible = entry?.isIntersecting ?? false
        update()
      })
      intersection.observe(root.value)
      document.addEventListener('visibilitychange', update)
      update()
    }
    function detach() {
      attached = false
      follow?.release()
      resize?.disconnect()
      intersection?.disconnect()
      document.removeEventListener('visibilitychange', update)
      update()
    }
    onMounted(attach)
    onActivated(attach)
    onDeactivated(detach)
    onBeforeUnmount(detach)
    return () =>
      h(
        'div',
        mergeProps(attrs, {
          ref: root,
          style: {
            overflow: 'hidden',
            minWidth: 0,
            width: '100%',
            ...(props.fade ? { maskImage: edgeFade, WebkitMaskImage: edgeFade } : {}),
          },
          onMouseenter: () => {
            hovered = true
            update()
          },
          onMouseleave: () => {
            hovered = false
            update()
          },
          onFocusin: () => {
            focused = true
            update()
          },
          onFocusout: (event: FocusEvent) => {
            focused =
              event.relatedTarget instanceof Node && !!root.value?.contains(event.relatedTarget)
            update()
          },
        }),
        slots.default?.(),
      )
  },
})
export const MMarquee = createMarquee(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Card: MCard,
    Image: MImage,
    MarqueeHost,
    Icon: MIcon,
  },
  'web',
)
