import {
  Application,
  LayoutBase,
  Utils,
  View,
  knownFolders,
  isIOS,
  type ViewBase,
} from '@nativescript/core'
import {
  checkEffectLayout,
  checkLayout,
  checkNativeLayout,
  nativeLayoutChildren,
  type Bounds,
} from '../../../test/layout-contract'

declare const __LAYOUT_ROTATE__: boolean
declare const __LAYOUT_NATIVE__: boolean
declare const __LAYOUT_SCROLL__: boolean

// Offer each effect's outer view the whole stack height through Core's child measurement.
// Run after the final geometry sample so the probe cannot affect any of the captured frames.
function measureEffects(columns: Record<string, LayoutBase>, failures: string[]) {
  const { layout } = Utils
  const heights: Record<string, number> = {}
  for (const [id, parent, index, height] of [
    ['gradient', 'effect-hero', 0, 300],
    ['particles', 'effect-form', 0, 160],
    ['confetti', 'effect-form', 1, 121],
  ] as const) {
    const column = columns[parent]!
    const effect = column.getChildAt(index)
    const widthSpec = layout.makeMeasureSpec(column.getMeasuredWidth(), layout.EXACTLY)
    for (const mode of ['AT_MOST', 'EXACTLY'] as const) {
      const heightSpec = layout.makeMeasureSpec(layout.toDevicePixels(805), layout[mode])
      const { measuredHeight } = View.measureChild(column, effect, widthSpec, heightSpec)
      const key = `${id} ${mode}`
      const actual = layout.toDeviceIndependentPixels(measuredHeight)
      heights[key] = actual
      if (!Number.isFinite(actual) || Math.abs(actual - height) > 1)
        failures.push(`${key}: expected ${height}, got ${actual}`)
    }
  }
  return heights
}

function rotate(landscape: boolean) {
  if (isIOS) {
    const preferences = UIWindowSceneGeometryPreferencesIOS.alloc().initWithInterfaceOrientations(
      landscape ? 24 : 2, // UIKit's landscape and portrait orientation masks.
    )
    Application.ios.window.windowScene!.requestGeometryUpdateWithPreferencesErrorHandler(
      preferences,
      (error: { localizedDescription: string }) => console.error(error.localizedDescription),
    )
  } else {
    const activity = Application.android.foregroundActivity
    activity.setRequestedOrientation(landscape ? 0 : 1)
  }
}

// Included only by --env.layoutCheck; results stay in the app's documents directory.
let sample = 0
const samples: {
  sample: number
  rotate: boolean
  views: Record<string, Bounds>
  effectHeights?: Record<string, number>
  failures: string[]
}[] = []
const timer = setInterval(() => {
  const root = Application.getRootView()
  if (!root) return
  const views: Record<string, Bounds> = {}
  const columns: Record<string, LayoutBase> = {}
  let effectHeights: Record<string, number> | undefined
  let action: View | undefined
  function visit(view: ViewBase) {
    if (view instanceof View && view.id && view.getLocationInWindow()) {
      views[view.id] = { ...view.getActualSize(), ...view.getLocationInWindow() }
      if (view.id === 'change-content') action = view
      if (view instanceof LayoutBase) columns[view.id] = view
    }
    view.eachChild((child) => {
      visit(child)
      return true
    })
  }
  visit(root)
  let failures: string[]
  try {
    failures = __LAYOUT_NATIVE__ ? checkNativeLayout(views, __LAYOUT_SCROLL__) : checkLayout(views)
    if (__LAYOUT_SCROLL__) {
      failures.push(...checkEffectLayout(views, sample === 2 || sample === 3))
      if (sample === 7) effectHeights = measureEffects(columns, failures)
    }
    if (sample >= 4) {
      const stable = __LAYOUT_NATIVE__
        ? ['change-content', ...nativeLayoutChildren]
        : ['change-content', 'percent-row', 'grow-row', 'wrap-row', 'dynamic-card']
      for (const id of stable) {
        if (Math.abs(views[id]!.height - samples[0]!.views[id]!.height) > 1) {
          failures.push(`${id} did not return to its original height`)
        }
      }
    }
  } catch (error) {
    failures = [String(error)]
  }
  samples.push({ sample, rotate: __LAYOUT_ROTATE__, views, effectHeights, failures })
  knownFolders.documents().getFile('layout-check.json').writeTextSync(JSON.stringify(samples))
  console.log('MAVIS_LAYOUT ' + JSON.stringify({ sample, failures }))
  if (sample === 1 || sample === 3) {
    action?.notify({ eventName: 'tap', object: action })
    if (__LAYOUT_ROTATE__) rotate(sample === 1)
  }
  if (++sample === 8) clearInterval(timer)
}, 2000)
