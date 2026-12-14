import { attachMotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { bottomSheet } from '@rafaelaugusto/jolt/web/bottom-sheet'
import { relateWebGestures } from './gesture-relate.js'
import { controlSheet } from './sheet-controller.js'

export const sheetMotion = controlSheet.bind(null, {
  create: bottomSheet,
  connect: (slot, gesture) => attachMotionGesture(slot, { gesture, relate: relateWebGestures }),
})
