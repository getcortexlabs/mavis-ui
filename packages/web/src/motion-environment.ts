import { onActivated, onBeforeUnmount, onDeactivated, onMounted, reactive, type Ref } from 'vue'
import { useMotionContext } from './motion-context.js'
import { followReducedMotion } from './reduced-motion.js'

/** Whether decorative loops may run: on screen, in a visible document, without reduced motion. */
export function useMotionEnvironment(element: Readonly<Ref<HTMLElement | undefined>>) {
  const state = reactive({ reduced: true, paused: true })
  const context = useMotionContext()
  let attached = false
  let visible = true
  let follow: ReturnType<typeof followReducedMotion> | undefined
  let observer: IntersectionObserver | undefined
  function update() {
    state.reduced = follow?.reduced ?? true
    state.paused = !attached || document.hidden || !visible
  }
  function connect() {
    const target = element.value
    if (attached || !target?.ownerDocument) return
    attached = true
    follow = followReducedMotion(context, target.ownerDocument, update)
    document.addEventListener('visibilitychange', update)
    observer = new IntersectionObserver(([entry]) => {
      const next = entry?.isIntersecting ?? false
      if (next === visible) return
      visible = next
      update()
    })
    observer.observe(target)
    update()
  }
  function disconnect() {
    if (!attached) return
    attached = false
    follow?.release()
    follow = undefined
    observer?.disconnect()
    observer = undefined
    document.removeEventListener('visibilitychange', update)
    update()
  }
  onMounted(connect)
  onActivated(connect)
  onDeactivated(disconnect)
  onBeforeUnmount(disconnect)
  return state
}

/** A one-off reading for a moment that should not start hidden or under reduced motion. */
export function useMotionAllowed() {
  const context = useMotionContext()
  return () => {
    if (typeof document === 'undefined' || document.hidden) return false
    const lease = context.acquire(document)
    try {
      return !lease.runtime.reducedMotion()
    } finally {
      lease.release()
    }
  }
}
