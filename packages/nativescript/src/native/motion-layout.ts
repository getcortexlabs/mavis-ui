import { isAndroid, type View } from '@nativescript/core'

/** Android can request another layout without changing the already committed bounds. */
export function hasNativeMotionLayout(view: View): boolean {
  if (!view.isLoaded || !view.nativeViewProtected || (!isAndroid && !view.isLayoutValid))
    return false
  const size = view.getActualSize()
  return !!size && size.width > 0 && size.height > 0
}
