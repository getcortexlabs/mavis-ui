import {
  cloneVNode,
  defineComponent,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  type ComponentPublicInstance,
} from 'vue'
import type { ChartSight as Sight } from '@getcortexlabs/mavis-core/vue'
import { useMotionContext } from '../motion-context.js'
import { followReducedMotion } from '../reduced-motion.js'

/**
 * Reports when its only child first scrolls into view, without adding a wrapper. It stops
 * observing once seen; charts use it to start their entrance exactly once.
 */
export const ChartSight = defineComponent({
  name: 'MavisChartSight',
  emits: { sight: (_state: Sight) => true },
  setup(_, { slots, emit }) {
    const child = ref<Element | ComponentPublicInstance | null>(null)
    const context = useMotionContext()
    let observer: IntersectionObserver | undefined,
      follow: ReturnType<typeof followReducedMotion> | undefined,
      seen = false
    function element() {
      const value = child.value
      const node = value instanceof Element ? value : value?.$el
      return node instanceof Element ? node : undefined
    }
    function disconnect() {
      observer?.disconnect()
      observer = undefined
      follow?.release()
      follow = undefined
    }
    function connect() {
      const target = element()
      if (seen || observer || !target) return
      if (typeof IntersectionObserver !== 'function') {
        seen = true
        emit('sight', { visible: true, reduced: false })
        return
      }
      follow = followReducedMotion(context, target.ownerDocument, () => {})
      observer = new IntersectionObserver(([entry]) => {
        const visible = Boolean(entry?.isIntersecting),
          reduced = follow?.reduced ?? false
        if (visible) {
          seen = true
          disconnect()
        }
        emit('sight', { visible, reduced })
      })
      observer.observe(target)
    }
    onMounted(connect)
    onActivated(connect)
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)
    return () => {
      const [only] = slots.default?.() ?? []
      return only ? cloneVNode(only, { ref: child }, true) : null
    }
  },
})
