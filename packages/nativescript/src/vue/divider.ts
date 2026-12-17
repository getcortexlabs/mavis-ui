import { registerElement, onBeforeUnmount, watch } from 'nativescript-vue'
import type { EventData } from '@nativescript/core'
import { GestureSurface, gestures } from '@rafaelaugusto/jolt/gestures'
import { attachMotionGesture, type MotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { relateNativeGestures } from '../native/gesture-relate'
registerElement('MavisDivider', () => GestureSurface, { viewFlags: 4 })
export function useDivider(options: {
  vertical(): boolean
  travel(): number
  disabled(): boolean
  gesture(): MotionGesture | undefined
  value(): number
  begin(): boolean
  update(value: number): void
  end(velocity: number, released: number): void
  cancel(): void
}) {
  let view: GestureSurface | undefined, dispose: (() => void) | undefined
  function release() {
    dispose?.()
    dispose = undefined
  }
  function attach() {
    release()
    if (!view || options.disabled()) return
    const vertical = options.vertical(),
      slot = options.gesture()
    let origin = 0,
      factor = 0
    const input = gestures(view, {
      pan: { axis: vertical ? 'y' : 'x', threshold: 3 },
      onStart() {
        const size = options.travel()
        factor = size && options.begin() ? 100 / size : 0
        origin = options.value()
      },
      onMove(e) {
        if (factor) options.update(origin + factor * (vertical ? e.y : e.x))
      },
      onEnd(e) {
        if (factor) {
          const released = origin + factor * (vertical ? e.y : e.x)
          options.update(released)
          options.end(factor * (vertical ? e.velocityY : e.velocityX), released)
        }
        input.jumpTo({ x: 0, y: 0 })
      },
      onCancel() {
        options.cancel()
        input.jumpTo({ x: 0, y: 0 })
      },
    })
    const detach =
      slot && attachMotionGesture(slot, { gesture: input, relate: relateNativeGestures })
    dispose = () => {
      detach?.()
      input.dispose()
      options.cancel()
    }
  }
  watch(() => [options.gesture(), options.vertical(), options.disabled()], attach)
  onBeforeUnmount(release)
  return {
    onLoaded(e: EventData) {
      view = e.object as GestureSurface
      attach()
    },
    onUnloaded() {
      release()
      view = undefined
    },
  }
}
