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
import { createDashboardEffects, dashboardEnvironmentProps } from '@getcortexlabs/mavis-core/vue'
import { MBox } from './layout.js'
import { useMotionContext } from '../motion-context.js'
import { followReducedMotion } from '../reduced-motion.js'
import { installMotionFeatures } from '../motion-features.js'
import { particles } from '../features/effects.js'
import { gradient } from '../features/paint.js'
import { values } from '../features/values.js'

installMotionFeatures([gradient, particles, values])
const Environment = defineComponent({
  inheritAttrs: false,
  props: dashboardEnvironmentProps,
  emits: ['environment'],
  setup(_props, { attrs, slots, emit }) {
    const root = ref<HTMLElement>()
    let attached = false,
      visible = true,
      follow: ReturnType<typeof followReducedMotion> | undefined,
      observer: IntersectionObserver | undefined
    const context = useMotionContext()
    function update() {
      emit('environment', {
        reduced: follow?.reduced ?? true,
        paused: !attached || document.hidden || !visible,
      })
    }
    function connect() {
      if (attached || !root.value) return
      attached = true
      follow = followReducedMotion(context, root.value.ownerDocument, update)
      document.addEventListener('visibilitychange', update)
      observer = new IntersectionObserver(([entry]) => {
        const next = entry?.isIntersecting ?? false
        if (next !== visible) {
          visible = next
          update()
        }
      })
      observer.observe(root.value)
      update()
    }
    function disconnect() {
      attached = false
      follow?.release()
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
      update()
    }
    onMounted(connect)
    onActivated(connect)
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)
    return () =>
      h(
        'div',
        mergeProps(attrs, { ref: root, style: { minWidth: 0, width: '100%' } }),
        slots.default?.(),
      )
  },
})

export const { MGradientBackground, MParticleField, MConfetti } = createDashboardEffects(
  { Box: MBox, Environment },
  'web',
)
