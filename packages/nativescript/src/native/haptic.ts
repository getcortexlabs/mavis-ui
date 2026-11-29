import { Application, isAndroid, isIOS, type View } from '@nativescript/core'
import { reducedMotion } from '@rafaelaugusto/jolt'
import type { MotionHapticResult, MotionHapticStyle } from '@getcortexlabs/mavis-core/experimental'

interface AndroidView {
  getWindowToken(): unknown
  isShown(): boolean
  hasWindowFocus(): boolean
  performHapticFeedback(effect: number): boolean
}
declare const android: {
  os: { Build: { VERSION: { SDK_INT: number } } }
  view: {
    HapticFeedbackConstants: Record<
      'LONG_PRESS' | 'CONTEXT_CLICK' | 'CLOCK_TICK' | 'KEYBOARD_TAP',
      number
    >
  }
}
declare const UIImpactFeedbackGenerator: {
  alloc(): { initWithStyle(style: number): { impactOccurred(): void } }
}
declare const UIApplication: { sharedApplication: { applicationState: number } }

const iosStyles: Record<MotionHapticStyle, number> = { light: 0, medium: 1, heavy: 2 }

/** The same platform effects and conditions Jolt uses for animation cues, on request. */
export function nativeHaptic(view: View, style: MotionHapticStyle): MotionHapticResult {
  if (isAndroid) {
    const native = view.nativeViewProtected as AndroidView | undefined
    if (typeof android === 'undefined') return { backend: 'none', status: 'unavailable' }
    if (reducedMotion()) return { backend: 'native-impact', status: 'disabled' }
    if (
      !native ||
      !view.isLoaded ||
      Application.suspended ||
      !native.getWindowToken() ||
      !native.isShown() ||
      !native.hasWindowFocus()
    )
      return { backend: 'native-impact', status: 'blocked' }
    const sdk = android.os.Build.VERSION.SDK_INT
    const constants = android.view.HapticFeedbackConstants
    const effect =
      style === 'heavy'
        ? constants.LONG_PRESS
        : style === 'medium' && sdk >= 23
          ? constants.CONTEXT_CLICK
          : style === 'light' && sdk >= 21
            ? constants.CLOCK_TICK
            : constants.KEYBOARD_TAP
    return {
      backend: 'native-impact',
      status: native.performHapticFeedback(effect) ? 'requested' : 'blocked',
    }
  }
  if (!isIOS || typeof UIImpactFeedbackGenerator === 'undefined')
    return { backend: 'none', status: 'unavailable' }
  if (reducedMotion()) return { backend: 'native-impact', status: 'disabled' }
  const native = view.nativeViewProtected as { window?: unknown } | undefined
  if (!native?.window || !view.isLoaded || UIApplication.sharedApplication.applicationState !== 0)
    return { backend: 'native-impact', status: 'blocked' }
  const generator = UIImpactFeedbackGenerator.alloc().initWithStyle(iosStyles[style])
  generator.impactOccurred()
  return { backend: 'native-impact', status: 'requested' }
}
