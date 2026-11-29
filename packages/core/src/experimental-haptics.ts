export type MotionHapticStyle = 'light' | 'medium' | 'heavy'
/**
 * requested: the platform accepted the request. It is never proof of tactile output, and a Web
 * vibration length is not a native impact intensity.
 * disabled: reduced motion is in effect. blocked: the page or app is not active, there was no
 * user activation yet, or the platform refused. unavailable: no haptic backend.
 */
export interface MotionHapticResult {
  readonly backend: 'native-impact' | 'vibration' | 'none'
  readonly status: 'requested' | 'unavailable' | 'blocked' | 'disabled'
}

export function assertMotionHapticStyle(style: unknown): asserts style is MotionHapticStyle {
  if (style !== 'light' && style !== 'medium' && style !== 'heavy')
    throw new TypeError('A haptic request needs light, medium or heavy.')
}
