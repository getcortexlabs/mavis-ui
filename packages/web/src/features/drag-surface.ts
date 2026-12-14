import type { WebMotionValue } from '@rafaelaugusto/jolt/web'
import type { drag } from '@rafaelaugusto/jolt/web/gestures'
import { relateWebGestures } from '../gesture-relate.js'
import type { WebMotionFeature } from '../motion-features.js'

export function dragSurface(webDrag: typeof drag): NonNullable<WebMotionFeature['surface']> {
  return ({ target, owner, enabled, refreshes }) => ({
    drag(options) {
      // An interactive Card owns input through its surface button. Jolt must treat that
      // button as the handle, while translation still belongs to the surrounding card.
      // Only a direct child qualifies: nested controls keep their own pointer input.
      const handle = target.querySelector<HTMLElement>(':scope > .m-card-action') ?? undefined
      const { fromPress, value, ...dragOptions } = options
      const control = webDrag(owner, target, {
        ...dragOptions,
        ...(value && { value: value as WebMotionValue }),
        handle,
        dragFromPress: fromPress,
        disabled: !enabled(),
        onMove: options.onMove
          ? (event) =>
              options.onMove!({
                x: event.x,
                y: event.y,
                velocityX: event.velocity.x,
                velocityY: event.velocity.y,
              })
          : undefined,
        onRelease: options.onRelease
          ? (event) =>
              options.onRelease!({
                x: event.x,
                y: event.y,
                velocityX: event.velocity.x,
                velocityY: event.velocity.y,
              })
          : undefined,
      })
      let paused = false
      const refresh = () => {
        const disabled = paused || !enabled()
        control.update({ disabled })
        if (disabled) control.animation?.stop()
      }
      refreshes.set(control, refresh)
      return {
        gesture: control,
        get position() {
          return control.position
        },
        relate: relateWebGestures,
        get dragging() {
          return control.dragging
        },
        pause() {
          paused = true
          refresh()
        },
        resume() {
          paused = false
          refresh()
        },
        cancel() {
          control.cancel()
          control.animation?.stop()
        },
        dispose() {
          refreshes.delete(control)
          control.dispose()
        },
      }
    },
  })
}
