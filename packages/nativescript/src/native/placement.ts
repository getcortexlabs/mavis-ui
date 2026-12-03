import type { View } from '@nativescript/core'
import type { TransferPlacement } from '@getcortexlabs/mavis-core/vue'

const viewOf = (node: unknown) =>
  (node as { nativeView?: View } | undefined)?.nativeView ?? (node as View | undefined)

/** Window position in DIPs, once the view has been laid out. */
export const placement: TransferPlacement = {
  locate(node) {
    const view = viewOf(node)
    if (!view?.isLoaded || !view.isLayoutValid) return
    const point = view.getLocationInWindow()
    return point ? { x: point.x, y: point.y } : undefined
  },
  place(node, done) {
    const view = viewOf(node)
    if (!view?.isLoaded) return () => {}
    const placed = () => {
      const point = placement.locate(view)
      if (!point) return false
      view.off('layoutChanged', placed)
      done(point)
      return true
    }
    if (placed()) return () => {}
    view.on('layoutChanged', placed)
    return () => view.off('layoutChanged', placed)
  },
}
