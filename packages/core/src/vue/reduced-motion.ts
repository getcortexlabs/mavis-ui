/** A renderer can read one application preference or bind to a region during Vue setup. */
export type MotionPreference =
  (() => boolean) | { useReducedMotion(settle?: () => void): () => boolean }

/** Capture the owner here, then read its current policy when the action occurs. */
export function useReducedMotion(preference?: MotionPreference, settle?: () => void) {
  if (typeof preference === 'function') return preference
  return preference?.useReducedMotion(settle) ?? (() => false)
}
