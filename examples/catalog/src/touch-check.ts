import {
  Frame,
  View,
  Utils,
  ScrollView,
  Label,
  Screen,
  knownFolders,
  isIOS,
} from '@nativescript/core'

declare const __MOTION_CHECK__: string
// Only the dedicated stall fixture samples native poses. The ordinary deck test
// continues to observe release counters on demand, without per-frame callbacks.
let stall: ReturnType<typeof observeDeck> | undefined
function observeDeck(card: View) {
  const siblings: View[] = []
  card.parent!.eachChild((child) => {
    if (child instanceof View) siblings.push(child)
    return true
  })
  const index = siblings.indexOf(card)
  const back = siblings[index - 1]!
  const stamp = siblings[index + 1]!
  const sample = () => {
    const front = card.nativeViewProtected
    const behind = back.nativeViewProtected
    const accept = stamp.nativeViewProtected
    if (isIOS) {
      const read = (layer: { valueForKeyPath(key: string): unknown }, key: string) =>
        Number(layer.valueForKeyPath('transform.' + key))
      return {
        x: read(front.layer, 'translation.x'),
        tilt: (read(front.layer, 'rotation.z') * 180) / Math.PI,
        stamp: Number(accept.layer.opacity),
        back: read(behind.layer, 'translation.y'),
      }
    }
    return {
      x: Utils.layout.toDeviceIndependentPixels(front.getTranslationX()),
      tilt: Number(front.getRotation()),
      stamp: Number(accept.getAlpha()),
      back: Utils.layout.toDeviceIndependentPixels(behind.getTranslationY()),
    }
  }
  const result: {
    before?: ReturnType<typeof sample>
    after?: ReturnType<typeof sample>
    elapsed?: number
  } = {}
  const deadline = Date.now() + 30000
  function inspect() {
    if (!card.isLoaded || Date.now() > deadline) return
    const before = sample()
    if (before.x < 15 || before.x > 85) {
      requestAnimationFrame(inspect)
      return
    }
    result.before = before
    const start = Date.now()
    while (Date.now() - start < 85) {
      /* one synchronous application task */
    }
    result.after = sample()
    result.elapsed = Date.now() - start
  }
  requestAnimationFrame(inspect)
  return result
}

const errors: string[] = []
export const recordError = (error: unknown) => errors.push(String(error))
// Observations only: the external runner injects OS taps and swipes. No notify(),
// direct gesture callbacks, scrollTo or synthetic component activation here.
setInterval(() => {
  const page = Frame.topmost()?.currentPage
  if (!page) return
  const views: Record<string, unknown> = {}
  let scroll = 0
  const visit = (view: View) => {
    if (view instanceof ScrollView) scroll = view.verticalOffset
    if (__MOTION_CHECK__ === 'deck-stall' && view.id === 'controlled-card' && !stall)
      stall = observeDeck(view)
    if (view.id) {
      if (view.accessibilityIdentifier !== view.id) view.accessibilityIdentifier = view.id
      const rect = view.getLocationOnScreen()
      views[view.id] = {
        ...rect,
        ...view.getActualSize(),
        text: view instanceof Label ? view.text : undefined,
      }
    }
    view.eachChild((child) => {
      if (child instanceof View) visit(child)
      return true
    })
  }
  visit(page)
  knownFolders
    .documents()
    .getFile('touch-check.json')
    .writeTextSync(
      JSON.stringify({
        views,
        scroll,
        errors,
        stall,
        scale: Screen.mainScreen.scale,
        platform: isIOS ? 'ios' : 'android',
      }),
    )
}, 200)
