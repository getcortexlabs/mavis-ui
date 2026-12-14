import { drag } from '../features/input.js'
import { motionSurfaceAdapter } from '@getcortexlabs/mavis-core/experimental'
import { webSurfaceTarget } from '../motion-surface.js'
import { placement } from '../placement.js'
import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onMounted,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  ref,
  watch,
  type PropType,
} from 'vue'
import {
  createColorPicker,
  createGauge,
  createSwipeDeck,
  createTransferList,
  createTour,
  createMarquee,
  tourHostProps,
  marqueeHostProps,
} from '@getcortexlabs/mavis-core/vue'
import type { gaugeGeometry } from '@getcortexlabs/mavis-core'
import { MBox, MColumn, MRow } from './layout.js'
import { useMotionContext } from '../motion-context.js'
import { followReducedMotion, webMotionPreference } from '../reduced-motion.js'
import { MStack } from './MStack.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { MIcon } from './MIcon.js'
import { MInput } from './MInput.js'
import { MImage } from './MImage.js'
import { MButton } from './MButton.js'
import { MSlider } from './MSlider.js'
import { MCheckbox } from './MCheckbox.js'
import { MNumberFlow } from './interactive.js'
import { MPopover } from './MPopover.js'
import { ChartSight } from './ChartSight.js'
import { installMotionFeatures } from '../motion-features.js'
import { shapes } from '../features/effects.js'
import { gradient } from '../features/paint.js'

installMotionFeatures([gradient, shapes])

const GaugeFallback = defineComponent({
  props: {
    geometry: { type: Object as PropType<ReturnType<typeof gaugeGeometry>>, required: true },
    size: Number,
    strokeWidth: Number,
    color: String,
    track: String,
    bands: {
      type: Array as PropType<readonly { start: number; end: number; color: string }[]>,
      default: () => [],
    },
    hidden: Boolean,
  },
  setup(props) {
    return () =>
      h(
        'svg',
        {
          viewBox: props.geometry.viewBox.join(' '),
          width: '100%',
          height: '100%',
          'aria-hidden': true,
          style: { gridArea: '1 / 1', visibility: props.hidden ? 'hidden' : 'visible' },
        },
        [
          h('path', {
            d: props.geometry.path,
            fill: 'none',
            stroke: props.track,
            'stroke-width': props.strokeWidth,
            'stroke-linecap': 'round',
          }),
          ...props.bands.map((band, index) =>
            h('path', {
              key: index,
              d: props.geometry.path,
              fill: 'none',
              stroke: band.color,
              'stroke-width': props.strokeWidth,
              pathLength: 1,
              'stroke-dasharray': `0 ${band.start} ${band.end - band.start} 1`,
            }),
          ),
          h('path', {
            d: props.geometry.path,
            fill: 'none',
            stroke: props.color,
            'stroke-width': props.strokeWidth,
            'stroke-linecap': 'round',
            pathLength: 1,
            'stroke-dasharray': `${props.geometry.ratio} 1`,
          }),
        ],
      )
  },
})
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
const ui = {
  Box: MBox,
  Column: MColumn,
  Row: MRow,
  Stack: MStack,
  Card: MCard,
  Text: MText,
  Input: MInput,
  Image: MImage,
  Button: MButton,
  Slider: MSlider,
  Checkbox: MCheckbox,
  NumberFlow: MNumberFlow,
  GaugeFallback,
  MarqueeHost,
  Sight: ChartSight,
}
export const MColorPicker = createColorPicker(ui, 'web')
export const MGauge = createGauge(ui, 'web')
// Keep the graph interpreter out of applications which register, but never mount, a deck.
let interaction: typeof import('@rafaelaugusto/jolt/web/interaction').interaction | undefined
export const MSwipeDeck = createSwipeDeck(ui, 'web', {
  Card: MCard,
  prepare(card, ready) {
    if (interaction) {
      ready()
      return () => {}
    }
    installMotionFeatures([drag])
    const { target } = webSurfaceTarget(motionSurfaceAdapter(card))
    // Even the gap between pointerdown and pan activation belongs to the first
    // drag session. Keep that session until reattachment if the user got here first.
    let waiting = true
    const cancel = () => {
      waiting = false
      target.removeEventListener('pointerdown', cancel, true)
    }
    target.addEventListener('pointerdown', cancel, { capture: true, once: true })
    void import('@rafaelaugusto/jolt/web/interaction').then(
      (module) => {
        interaction = module.interaction
        if (!waiting) return
        cancel()
        ready()
      },
      // An offline page can still complete swipes with the session it already owns.
      cancel,
    )
    return cancel
  },
  attach(document, slots, release) {
    const { runtime } = webSurfaceTarget(motionSurfaceAdapter(slots.card!))
    const elements = Object.fromEntries(
      Object.entries(slots).map(([name, slot]) => [
        name,
        webSurfaceTarget(motionSurfaceAdapter(slot)).target,
      ]),
    )
    return interaction!(runtime, document, 'deck', elements, { on: { release } })
  },
})
export const MTransferList = createTransferList(
  { ...ui, ...placement, reduced: webMotionPreference },
  'web',
)
export const MMarquee = createMarquee({ ...ui, Icon: MIcon }, 'web')
export const { MTour, MTourTarget } = createTour(
  { ...ui, Popover: MPopover, Host: TourHost, TargetHost },
  'web',
)
