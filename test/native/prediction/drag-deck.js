// Hold the executor constant for the A/B test. The optional graph renderer
// follows raw input, so the control must also run through the drag session.
export * from 'measured-core'
import { createSwipeDeck as create } from 'measured-core'
export function createSwipeDeck(ui, platform) {
  return create(ui, platform)
}
