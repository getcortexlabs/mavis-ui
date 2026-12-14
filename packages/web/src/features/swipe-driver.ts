// The first contact must work even on Jolt RC.28. The Vite plugin resolves the
// smaller value-only implementation when the consumer's installed Jolt exports it.
export { drag as dragValue } from '@rafaelaugusto/jolt/web/gestures'
