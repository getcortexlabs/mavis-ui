import type { TransferPlacement } from '@getcortexlabs/mavis-core/vue'

/** Where an element sits in the viewport; layout is synchronous, so it is already placed. */
export const placement: TransferPlacement = {
  locate(node) {
    if (!(node instanceof Element) || !node.isConnected) return
    const box = node.getBoundingClientRect()
    return { x: box.left, y: box.top }
  },
  place(node, done) {
    const point = placement.locate(node)
    if (point) done(point)
    return () => {}
  },
}
