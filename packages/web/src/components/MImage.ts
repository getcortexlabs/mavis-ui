import { LoadingDecoration } from './LoadingDecoration.js'
import { useImageReveal } from '@getcortexlabs/mavis-core/vue'
import { zoomable } from '@rafaelaugusto/jolt/web/zoom'
import { installMotionFeatures } from '../motion-features.js'
import { blur } from '../features/effects.js'
import { createImageView } from './image-view.js'

installMotionFeatures([blur])

export const MImage = /* @__PURE__ */ createImageView({
  zoomable,
  LoadingDecoration,
  useImageReveal,
})
