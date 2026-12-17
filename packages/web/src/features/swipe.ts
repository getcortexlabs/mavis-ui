import { dragValue } from '@rafaelaugusto/jolt/web/value-drag'
import { dragSurface } from './drag-surface.js'
import { coreValues } from './values.js'
import type { WebMotionFeature } from '../motion-features.js'

// Both swipe controls drive one borrowed number. They never request decay or progress.
export const swipe: WebMotionFeature = {
  name: 'swipe',
  requires: [coreValues],
  surface: /* @__PURE__ */ dragSurface((owner, target, options) => {
    if (!options?.value || !options.axis || options.axis === 'both' || options.release === 'decay')
      throw new TypeError('Swipe requires a single value and spring release')
    return dragValue(owner, target, {
      ...options,
      value: options.value,
      axis: options.axis,
      release: 'spring',
    })
  }),
}
