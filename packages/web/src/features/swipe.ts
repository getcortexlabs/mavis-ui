import { dragValue } from './swipe-driver.js'
import { dragSurface } from './drag-surface.js'
import { coreValues } from './values.js'
import type { WebMotionFeature } from '../motion-features.js'

// Both swipe controls drive one borrowed number. They never request decay or progress.
export const swipe: WebMotionFeature = {
  name: 'swipe',
  requires: [coreValues],
  surface: /* @__PURE__ */ dragSurface(dragValue),
}
