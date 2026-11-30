import { Application, Frame, isAndroid, Utils, type View } from '@nativescript/core'

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function views(
  root: View | undefined = Frame.topmost()?.currentPage ?? Application.getRootView(),
): View[] {
  if (!root) return []
  const found = [root]
  root.eachChildView((child) => {
    found.push(...views(child))
    return true
  })
  return found
}

function pageButton(page: number) {
  return views().find(
    (view) =>
      view.id?.endsWith(`-page-${page}`) ||
      (view.accessibilityRole === 'button' &&
        new RegExp(`^(Page|Página) ${page}(?:\\.|$)`).test(view.accessibilityLabel || '')),
  )
}

function current(button: View) {
  return /(?:Current|Atual)/.test(button.accessibilityLabel)
}

async function ready(page: number) {
  for (let i = 0; i < 100; i++) {
    const button = pageButton(page)
    if (button?.isLoaded && button.isEnabled && button.getActualSize().width > 0) return button
    await wait(50)
  }
  const controls = views()
    .filter((view) => view.id || view.accessibilityLabel)
    .map((view) => ({
      id: view.id,
      label: view.accessibilityLabel,
      enabled: view.isEnabled,
      size: view.getActualSize(),
    }))
  throw new Error(`Page ${page} did not become actionable: ${JSON.stringify(controls)}`)
}

function activate(button: View) {
  if (isAndroid) button.android.performClick()
  else button.ios.sendActionsForControlEvents(1 << 6) // UIControlEventTouchUpInside
}

function translation(view: View) {
  if (isAndroid)
    return Math.hypot(
      Utils.layout.toDeviceIndependentPixels(view.android.getTranslationX()),
      Utils.layout.toDeviceIndependentPixels(view.android.getTranslationY()),
    )
  const layer = view.ios.layer.presentationLayer() ?? view.ios.layer
  return Math.hypot(layer.transform.m41, layer.transform.m42)
}

/** Runs on the mounted shared Pagination catalog, including its asynchronous page acceptance. */
export async function checkPagination() {
  const second = await ready(2)
  activate(second)
  for (let i = 0; i < 100 && !current(second); i++) await wait(25)
  if (!current(second)) throw new Error('The native page 2 action did not update pagination.')
  await wait(350)
  const last = await ready(5)
  const slot = last.parent as View
  const row = slot.parent as View
  const before = slot.getLocationRelativeTo(row)
  // UIKit can decline keyboard focus on a button without Full Keyboard Access.
  if (isAndroid) last.android.requestFocusFromTouch()
  else last.ios.becomeFirstResponder()
  const hasFocus = () =>
    isAndroid ? last.android.isFocused() : !!(last.ios.isFirstResponder || last.ios.isFocused)
  const focusedAtActivation = hasFocus()
  activate(last)
  let peakTranslation = 0
  for (let i = 0; i < 65; i++) {
    peakTranslation = Math.max(peakTranslation, translation(slot))
    await wait(16)
  }
  const after = slot.getLocationRelativeTo(row)
  if (focusedAtActivation && !hasFocus())
    throw new Error(
      `Pagination lost native focus after the accepted request: ${JSON.stringify({
        last: last.id,
        loaded: last.isLoaded,
        enabled: last.isEnabled,
        frame: last.page?.frame?.currentPage === last.page,
        focused: views()
          .filter((view) =>
            isAndroid
              ? view.android?.isFocused()
              : view.ios?.isFirstResponder || view.ios?.isFocused,
          )
          .map((view) => ({
            id: view.id,
            label: view.accessibilityLabel,
            type: view.constructor.name,
          })),
      })}`,
    )
  if (pageButton(5) !== last || !current(last) || !pageButton(4) || pageButton(2))
    throw new Error('The final page did not retain its action in the shifted window.')
  if (
    !before ||
    !after ||
    Math.hypot(after.x - before.x, after.y - before.y) < 1 ||
    peakTranslation > 0.5
  )
    throw new Error(
      `Expected an immediate page-window change: ${JSON.stringify({ before, after, peakTranslation })}`,
    )
  return {
    page: 5,
    before,
    after,
    peakTranslation,
    focusedAtActivation,
    focusedAfterAcceptance: hasFocus(),
  }
}
