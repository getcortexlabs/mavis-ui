import { createApp, h } from 'vue'
import { MButton, MBox } from '@getcortexlabs/mavis-web'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { coreValues } from '@getcortexlabs/mavis-web/motion'
import { useMavisWebMotion } from '@getcortexlabs/mavis-web/experimental'
import { createMotionSurface, createMotionRegion } from '@getcortexlabs/mavis-core/experimental'
import { fullEngine } from '@rafaelaugusto/jolt/web/engine'

const motionSurface = createMotionSurface()
const motionRegion = createMotionRegion()
const app = createApp({
  setup() {
    useMavisWebMotion(motionRegion, (scope, root) => {
      const attach = () => {
        const target = root.querySelector<HTMLElement>('#press-target')!
        fullEngine(scope).animate(target, { x: 40 }, { duration: 120, layer: 'travel' })
      }
      window.addEventListener('attach-engine', attach)
      return () => window.removeEventListener('attach-engine', attach)
    })
    return () =>
      h(MBox, { motionRegion }, () =>
        h(MButton, { id: 'press-target', text: 'Save', style: 'width: 160px', motionSurface }),
      )
  },
})
app.use(createMavisServices({ motion: [coreValues] }))
const stop = motionSurface.use((motion) => {
  motion.set({ x: 20, scale: 1.2 })
})
app.mount('#app')
window.addEventListener(
  'dispose-page',
  () => {
    stop()
    app.unmount()
  },
  { once: true },
)
