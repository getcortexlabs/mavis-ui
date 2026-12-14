import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'
import { createTour, tourHostProps } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MPopover } from './MPopover.js'

const TourHost = defineComponent({
  inheritAttrs: false,
  props: tourHostProps,
  setup(props, { attrs, slots }) {
    let saved: HTMLElement | null = null,
      lastFocused: HTMLElement | null = null
    const remember = (event: Event) => {
      if (props.active) return
      const element =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(
              'button, a[href], input, select, textarea, [tabindex]',
            )
          : null
      if (element) lastFocused = element
    }
    onMounted(() => {
      document.addEventListener('focusin', remember, true)
      document.addEventListener('pointerdown', remember, true)
    })
    onBeforeUnmount(() => {
      document.removeEventListener('focusin', remember, true)
      document.removeEventListener('pointerdown', remember, true)
    })
    watch(
      () => props.active,
      (active, wasActive) => {
        if (typeof document === 'undefined') return
        if (active && !wasActive)
          saved =
            document.activeElement instanceof HTMLElement &&
            document.activeElement !== document.body
              ? document.activeElement
              : lastFocused
        else if (!active)
          void nextTick(() => {
            if (!props.active && props.restoreFocus && saved?.isConnected)
              saved.focus({ preventScroll: true })
            saved = null
          })
      },
      { immediate: true, flush: 'pre' },
    )
    return () => h('div', attrs, slots.default?.())
  },
})
const TargetHost = defineComponent({
  inheritAttrs: false,
  props: tourHostProps,
  setup(props, { attrs, slots }) {
    const root = ref<HTMLElement>()
    const reveal = () => {
      if (props.active)
        root.value?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    }
    watch(
      () => props.active,
      () => void nextTick(reveal),
      { flush: 'post' },
    )
    onMounted(reveal)
    return () => h('div', mergeProps(attrs, { ref: root }), slots.default?.())
  },
})
export const { MTour, MTourTarget } = createTour(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Popover: MPopover,
    Host: TourHost,
    TargetHost,
  },
  'web',
)
