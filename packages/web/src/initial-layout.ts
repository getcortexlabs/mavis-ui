import {
  installMotionFeatures,
  isMotionFeatureInstalled,
  type WebMotionFeature,
} from './motion-features.js'

let pending: Promise<void> | undefined
export function prepareRows() {
  pending ??= import('./row-layout.js').then(
    ({ installRowLayout }) => installRowLayout(),
    () => {
      pending = undefined
    },
  )
}
// Never defer the data mutation to wait for an optional decoration. The full catalog
// and explicit feature installs always take precedence over this initial adapter.
const initialLayout: WebMotionFeature = {
  name: 'layout',
  region: () => ({
    animateLayout(change) {
      prepareRows()
      change()
      return { finished: Promise.resolve(false), stop() {} }
    },
  }),
}
export function ensureLayout() {
  if (!isMotionFeatureInstalled('layout')) installMotionFeatures([initialLayout])
}
