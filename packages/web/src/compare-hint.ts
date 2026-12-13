import { onBeforeUnmount, onDeactivated, ref } from 'vue'
import { compareHintFrames } from '@getcortexlabs/mavis-core/vue'
import { useMotionContext } from './motion-context.js'
import { motionValue } from '@rafaelaugusto/jolt/web/values'

/**
 * A one-time sway of a divider that shows it can move. Only the paint offset travels; the
 * value, its announcements and the parent's model never change. Reduced motion skips it.
 */
export function useCompareHint() {
  const offset = ref(0)
  const context = useMotionContext()
  let lease: ReturnType<typeof context.acquire> | undefined
  let value: ReturnType<typeof motionValue> | undefined
  let off: (() => void) | undefined
  let playback: { stop(): void } | undefined
  function stop() {
    playback?.stop()
    playback = undefined
    off?.()
    off = undefined
    value?.dispose()
    value = undefined
    lease?.release()
    lease = undefined
    offset.value = 0
  }
  function play(element: Element | undefined) {
    if (lease || !element?.isConnected) return
    lease = context.acquire(element.ownerDocument)
    if (lease.runtime.reducedMotion()) {
      stop()
      return
    }
    value = motionValue(lease.runtime, 0)
    off = value.subscribe((next) => {
      offset.value = next
    })
    const animation = lease.runtime.animate(value, compareHintFrames(), {
      type: 'tween',
      duration: 1400,
      ease: 'easeInOut',
    })
    playback = animation
    void animation.finished.then(() => {
      if (playback === animation) stop()
    })
  }
  onDeactivated(stop)
  onBeforeUnmount(stop)
  return { offset, play, stop }
}
