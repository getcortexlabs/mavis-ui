import { gestureRelations } from '@rafaelaugusto/jolt'
import type { MotionGestureRelate } from '@getcortexlabs/mavis-core/experimental'

/** One relation factory for every native recognizer, so drags and component gestures can relate. */
export const relateNativeGestures: MotionGestureRelate = (relations) => gestureRelations(relations)
