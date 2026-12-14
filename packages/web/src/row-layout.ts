import { installMotionFeatures } from './motion-features.js'
import { layout } from './features/layout.js'

export function installRowLayout() {
  installMotionFeatures([layout])
}
