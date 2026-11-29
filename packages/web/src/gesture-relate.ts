import { gestureRelations } from '@rafaelaugusto/jolt/web'
import type { MotionGestureRelate } from '@getcortexlabs/mavis-core/experimental'

/** One relation factory for every Web recognizer, so drags and component gestures can relate. */
export const relateWebGestures: MotionGestureRelate = (relations) => gestureRelations(relations)
