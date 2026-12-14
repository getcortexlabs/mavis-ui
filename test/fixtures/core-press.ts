import { createApp, h, ref } from 'vue'
import { MButton, MBox, MCard, MChip } from '@getcortexlabs/mavis-web'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { coreValues } from '@getcortexlabs/mavis-web/motion'
import { useMavisWebMotion } from '@getcortexlabs/mavis-web/experimental'
import { createMotionSurface, createMotionRegion } from '@getcortexlabs/mavis-core/experimental'
import { fullEngine } from '@rafaelaugusto/jolt/web/engine'

const layered = document.querySelector('#app')!.hasAttribute('data-layered')
const motionSurface = createMotionSurface()
const meter = createMotionSurface()
let clicks = 0
const motionRegion = createMotionRegion()
const app = createApp({
  setup() {
    const selected = ref(false)
    let activations = 0
    useMavisWebMotion(motionRegion, (scope, root) => {
      const attach = () => {
        const target = root.querySelector<HTMLElement>('#press-target')!
        fullEngine(scope).animate(target, { x: 40 }, { duration: 120, layer: 'travel' })
      }
      window.addEventListener('attach-engine', attach)
      return () => window.removeEventListener('attach-engine', attach)
    })
    return () =>
      h(MBox, { motionRegion }, () => [
        h(MButton, {
          id: 'press-target',
          text: 'Save',
          style: 'width: 160px',
          motionSurface: layered ? motionSurface : undefined,
          onClick: () => (document.body.dataset.clicks = String(++clicks)),
        }),
        h(MBox, { id: 'meter', motionSurface: meter }),
        h(
          MCard,
          {
            id: 'card',
            interactive: true,
            accessibilityLabel: 'Review',
            onClick: () => (document.body.dataset.activations = String(++activations)),
          },
          () =>
            h(MChip, {
              label: 'Ready',
              selectable: true,
              modelValue: selected.value,
              'onUpdate:modelValue': (value: boolean) => {
                selected.value = value
              },
            }),
        ),
        h(MButton, { text: 'Unavailable', id: 'disabled', disabled: true }),
      ])
  },
})
app.use(createMavisServices({ motion: [coreValues] }))
const stop = motionSurface.use((motion) => {
  motion.set({ x: 20 })
  motion.bind({ scale: motion.motionValue(1.2) })
})
const disconnectMeter = meter.use((motion) => {
  const position = motion.motionValue(8)
  motion.bind({ x: position })
  const move = () => position.set(32)
  window.addEventListener('move-meter', move)
  return () => window.removeEventListener('move-meter', move)
})
app.mount('#app')
window.addEventListener(
  'dispose-page',
  () => {
    disconnectMeter()
    stop()
    app.unmount()
  },
  { once: true },
)
