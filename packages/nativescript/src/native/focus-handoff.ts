import type { View } from '@nativescript/core'

declare const UIAccessibilityLayoutChangedNotification: number
declare const UIAccessibilityNotificationVoiceOverIdentifier: string
declare function UIAccessibilityPostNotification(notification: number, argument: unknown): void
declare function UIAccessibilityFocusedElement(technology: string): unknown

type AndroidView = {
  hasFocus(): boolean
  isAccessibilityFocused(): boolean
  isFocusable(): boolean
  isClickable(): boolean
  isEnabled(): boolean
  requestFocus(): boolean
  performAccessibilityAction(action: number, arguments_: unknown): boolean
  getChildCount?(): number
  getChildAt?(index: number): AndroidView
}
const accessibilityFocus = 64

function childViews(view: View) {
  const list: View[] = []
  view.eachChildView((child) => {
    list.push(child)
    return true
  })
  return list
}
function findAndroid(
  view: AndroidView | undefined,
  match: (view: AndroidView) => boolean,
): AndroidView | undefined {
  if (!view) return
  if (match(view)) return view
  for (let index = 0; index < (view.getChildCount?.() ?? 0); index++) {
    const found = findAndroid(view.getChildAt?.(index), match)
    if (found) return found
  }
}
/** Keyboard or screen-reader focus inside this view, read from the platform. */
// Read from the views themselves, so this module stays free of runtime imports.
function held(view: View): 'keyboard' | 'reader' | undefined {
  if (view.android) {
    const native = view.android as AndroidView | undefined
    if (native?.hasFocus()) return 'keyboard'
    return findAndroid(native, (child) => child.isAccessibilityFocused()) ? 'reader' : undefined
  }
  if (view.ios && typeof UIAccessibilityFocusedElement === 'function') {
    const focused = UIAccessibilityFocusedElement(
      UIAccessibilityNotificationVoiceOverIdentifier,
    ) as { isDescendantOfView?(view: unknown): boolean } | undefined
    return view.ios && focused?.isDescendantOfView?.(view.ios) ? 'reader' : undefined
  }
}
function focus(view: View, kind: 'keyboard' | 'reader') {
  if (view.android) {
    const target = findAndroid(
      view.android as AndroidView | undefined,
      (child) => child.isEnabled() && (child.isFocusable() || child.isClickable()),
    )
    if (!target) return false
    return kind === 'keyboard'
      ? target.requestFocus()
      : target.performAccessibilityAction(accessibilityFocus, null)
  }
  if (!view.ios) return false
  UIAccessibilityPostNotification(UIAccessibilityLayoutChangedNotification, view.ios)
  return true
}

/** Before a render removes the children at `leaving`, the nearest child that stays takes focus. */
export function handoffNativeFocus(container: View, leaving: readonly number[], count: number) {
  if (!container.isLoaded) return
  const children = childViews(container)
  if (children.length !== count) return
  const index = children.findIndex((child) => held(child))
  if (index < 0 || !leaving.includes(index)) return
  const kind = held(children[index]!)!
  for (let distance = 1; distance < count; distance++)
    for (const at of [index + distance, index - distance])
      if (at >= 0 && at < count && !leaving.includes(at) && focus(children[at]!, kind)) return
}
