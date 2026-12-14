import { swipe } from '../features/swipe.js'
import { motionSurfaceAdapter } from '@getcortexlabs/mavis-core/experimental'
import { webSurfaceTarget } from '../motion-surface.js'
import { createSwipeDeck } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { defineAsyncComponent, h, type FunctionalComponent } from 'vue'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { MButton } from './MButton.js'
import { installMotionFeatures } from '../motion-features.js'

installMotionFeatures([swipe])

// A text or slotted deck does not need zoom, image handoff or shimmer. Reserve the photo's
// geometry immediately and keep the native image readable if its enhancement cannot load.
const Cover: FunctionalComponent<{ src: string; height: number }> = (props) => {
  const { theme } = useMavisTheme()
  return h('img', {
    src: props.src,
    alt: '',
    style: {
      width: '100%',
      height: props.height + 'px',
      objectFit: 'cover',
      borderRadius: theme.value.radius.md + 'px',
    },
  })
}
Cover.inheritAttrs = false
const MImage = /* @__PURE__ */ defineAsyncComponent({
  loader: () =>
    import('./MImage.js').then(
      (m) => m.MImage,
      () => Cover,
    ),
  delay: 0,
  loadingComponent: Cover,
})

// Keep the graph interpreter out of applications which register, but never mount, a deck.
let interaction: typeof import('@rafaelaugusto/jolt/web/interaction').interaction | undefined
export const MSwipeDeck = createSwipeDeck(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Card: MCard,
    Image: MImage,
  },
  'web',
  {
    Card: MCard,
    prepare(card, ready) {
      if (interaction) {
        ready()
        return () => {}
      }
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
  },
)
