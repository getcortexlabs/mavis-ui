import { animate, motionValue, reducedMotion, stop, type MotionValue } from '@rafaelaugusto/jolt'
import { onBeforeUnmount, onDeactivated, ref } from 'nativescript-vue'
import { compareHintFrames } from '@getcortexlabs/mavis-core/vue'

/**
 * A one-time sway of a divider that shows it can move. Only the drawn offset travels; the value,
 * the slider and the parent's model never change. Reduced motion skips it.
 */
export function useCompareHint() {
  const offset = ref(0)
  let value: MotionValue | undefined
  let off: (() => void) | undefined
  function halt() {
    off?.()
    off = undefined
    if (value) stop(value)
    value = undefined
    offset.value = 0
  }
  function play() {
    if (value || reducedMotion()) return
    const current = motionValue(0)
    value = current
    off = current.subscribe((next) => {
      offset.value = next
    })
    void animate(current, compareHintFrames(), {
      type: 'tween',
      duration: 1400,
      ease: 'easeInOut',
    }).finished.then(() => {
      if (value === current) halt()
    })
  }
  onDeactivated(halt)
  onBeforeUnmount(halt)
  return { offset, play, stop: halt }
}
