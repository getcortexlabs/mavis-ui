import { computed, ref, watch } from 'vue'
import type { MotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { attachMotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { relateWebGestures } from './gesture-relate.js'
import { useConnectedMotion } from './connected-motion.js'
import { useMotionContext } from './motion-context.js'

export function useDivider(
  options: {
    vertical(): boolean
    direction(): number
    disabled(): boolean
    gesture(): MotionGesture | undefined
    value(): number
    begin(): boolean
    update(value: number): void
    end(velocity: number, released: number): void
    cancel(): void
    bounds(): DOMRect | undefined
  },
  absolute = false,
) {
  const refEl = ref<HTMLElement>()
  let cancel: (() => void) | undefined
  useConnectedMotion(
    computed(() => (options.disabled() ? undefined : refEl.value)),
    useMotionContext(),
    (runtime, target) => {
      let live = true,
        stop: (() => void) | undefined
      void import('./components/contact-driver.js').then(({ gestures }) => {
        if (!live) return
        stop = watch(
          () => [options.vertical(), options.direction(), options.gesture()] as const,
          ([vertical, direction, slot], _, cleanup) => {
            let origin = 0,
              travel = 0,
              held = false
            const axis = vertical ? 'y' : 'x'
            const factor = () => (100 * (vertical ? 1 : direction)) / travel
            const input = gestures(runtime, target, {
              pan: { axis, threshold: 1 },
              onContactStart(event) {
                const bounds = options.bounds()
                if (!bounds) return
                travel = vertical ? bounds.height : bounds.width
                if (!travel || !options.begin()) return
                held = true
                target.focus({ preventScroll: true })
                origin = absolute
                  ? ((vertical ? event.clientY - bounds.top : event.clientX - bounds.left) * 100) /
                    travel
                  : options.value()
                if (absolute) options.update(origin)
              },
              onMove(event) {
                if (held) options.update(origin + event[axis] * factor())
              },
              onEnd(event) {
                if (held) {
                  const released = origin + event[axis] * factor()
                  options.update(released)
                  held = false
                  options.end((vertical ? event.velocityY : event.velocityX) * factor(), released)
                }
                input.jumpTo({ x: 0, y: 0 })
              },
              onTap() {
                if (held) {
                  held = false
                  options.end(0, origin)
                }
              },
              onCancel() {
                if (held) options.cancel()
                held = false
                input.jumpTo({ x: 0, y: 0 })
              },
            })
            const detach =
              slot && attachMotionGesture(slot, { gesture: input, relate: relateWebGestures })
            cancel = () => input.cancel()
            cleanup(() => {
              if (held) options.cancel()
              cancel = undefined
              detach?.()
              input.dispose()
            })
          },
          { immediate: true },
        )
      })
      return () => {
        live = false
        stop?.()
      }
    },
  )
  return {
    ref: refEl,
    onKeydownCapture(event: KeyboardEvent) {
      if (event.key === 'Escape' && cancel) cancel()
    },
  }
}
