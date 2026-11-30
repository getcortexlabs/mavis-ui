import {
  Application,
  Button,
  Frame,
  GestureTypes,
  Label,
  ListView,
  ScrollView,
  TextField,
  Utils,
  View,
  isIOS,
  knownFolders,
} from '@nativescript/core'
import { configure } from '@rafaelaugusto/jolt'

// Direct NativeScript events and native presentation measurements, not OS touch replay.
const samples: { name: string; value: unknown; valid: boolean }[] = []
const failures: string[] = []
const startedAt = new Date().toISOString()
let active = 'startup'
let deadline = Date.now() + 15_000
let done = false
function save() {
  knownFolders
    .documents()
    .getFile('jolt15-check.json')
    .writeTextSync(
      JSON.stringify(
        { startedAt, platform: isIOS ? 'ios' : 'android', active, done, samples, failures },
        null,
        2,
      ),
    )
}
export function recordError(error: unknown) {
  failures.push(`${active}: ${String((error as Error)?.stack ?? error)}`)
  save()
}
function record(name: string, value: unknown, valid: boolean) {
  samples.push({ name: `${active}: ${name}`, value, valid })
  if (!valid) failures.push(`${active}: ${name}`)
  save()
}
async function wait(ms: number) {
  if (Date.now() > deadline) throw new Error('Case exceeded its 45 second deadline')
  await new Promise<void>((resolve) => setTimeout(resolve, ms))
}
async function until(predicate: () => boolean, name: string, timeout = 6000) {
  const end = Math.min(deadline, Date.now() + timeout)
  while (Date.now() < end) {
    if (predicate()) return
    await wait(50)
  }
  throw new Error(
    `Timed out: ${name}; scroll=${text('scroll-check-modes')}; list=${text('virtual-changes-state')}; exits=${text('exit-status')}; values=${text('combined-state')}`,
  )
}
function views(root: View | undefined = Frame.topmost()?.currentPage): View[] {
  if (!root) return []
  const result = [root]
  root.eachChildView((child) => {
    result.push(...views(child))
    return true
  })
  return result
}
const find = (id: string) => views().find((view) => view.id === id)
function required(id: string) {
  const view = find(id)
  if (!view) throw new Error(`Missing view ${id}`)
  return view
}
const text = (id: string) => (find(id) as Label | undefined)?.text ?? ''
function tap(id: string) {
  tapView(required(id))
}
function tapView(view: View) {
  const taps = view.getGestureObservers(GestureTypes.tap) ?? []
  if (!(view instanceof Button) && taps.length)
    for (const tap of taps)
      tap.callback.call(tap.context, { eventName: 'tap', object: view } as never)
  else view.notify({ eventName: 'tap', object: view })
}
function pose(id: string) {
  const view = required(id)
  const native = view.nativeViewProtected
  if (isIOS) {
    const layer = native.layer.presentationLayer() ?? native.layer
    return {
      x: Number(layer.valueForKeyPath('transform.translation.x')),
      y: Number(layer.valueForKeyPath('transform.translation.y')),
      scale: Number(layer.valueForKeyPath('transform.scale.x')),
      opacity: Number(layer.opacity),
    }
  }
  const density = Utils.layout.getDisplayDensity()
  return {
    x: Number(native.getTranslationX()) / density,
    y: Number(native.getTranslationY()) / density,
    scale: Number(native.getScaleX()),
    opacity: Number(native.getAlpha()),
  }
}
const near = (a: number, b: number, tolerance = 1) => Math.abs(a - b) <= tolerance
async function navigate(path: string, ready: string) {
  const { router } = require('./router') as typeof import('./router')
  await router.replace(path)
  await until(() => !!find(ready)?.isLoaded, `loaded ${path}`)
  await wait(100)
}

async function scrollExecution() {
  await until(() => !!find('scroll-check-auto')?.isLoaded, 'initial scroll surface', 12_000)
  // The page copies execution into text before native window geometry may exist. Read its
  // live diagnostics after layout, using the same explicit refresh available to the user.
  await until(() => {
    tap('scroll-check-refresh')
    return text('scroll-check-modes') === 'native,scheduler'
  }, 'compiled scroll backend')
  record('compiled and scheduler backends', text('scroll-check-modes'), true)
  const scroller = views().find((view) => view instanceof ScrollView) as ScrollView | undefined
  if (!scroller) throw new Error('Missing ScrollView')
  async function compare(offset: number, name: string) {
    scroller!.scrollToVerticalOffset(offset, false)
    await wait(180)
    const automatic = pose('scroll-check-auto'),
      fallback = pose('scroll-check-fallback')
    record(
      name,
      { offset: scroller!.verticalOffset, automatic, fallback },
      near(automatic.y, fallback.y) && near(automatic.opacity, fallback.opacity, 0.025),
    )
    return automatic.y
  }
  const before = await compare(0, 'initial paths agree')
  const top = required('scroll-check-section').getLocationRelativeTo(scroller)?.y
  if (top === undefined) throw new Error('Missing scroll section geometry')
  const moved = await compare(top + 240, 'scrolled paths agree')
  record('scroll changes the native presentation', { before, moved }, !near(before, moved, 3))
  tap('scroll-check-grow')
  await wait(150)
  tap('scroll-check-refresh')
  await compare(top + 420, 'resized section refreshes both ranges')
  tap('scroll-check-takeover')
  await wait(80)
  await compare(top + 100, 'explicit writes release the mapped channel')
  record(
    'takeover stays at the requested position',
    pose('scroll-check-auto'),
    near(pose('scroll-check-auto').y, -25) && near(pose('scroll-check-fallback').y, -25),
  )
  const previous = required('scroll-check-auto')
  tap('scroll-check-mount')
  await until(
    () => !find('scroll-check-auto') && text('scroll-check-modes') === 'released',
    'scroll detach',
  )
  tap('scroll-check-mount')
  await until(() => {
    if (!find('scroll-check-auto')?.isLoaded) return false
    tap('scroll-check-refresh')
    return text('scroll-check-modes') === 'native,scheduler'
  }, 'scroll remount')
  record(
    'new presentation owns fresh links',
    required('scroll-check-auto') !== previous,
    required('scroll-check-auto') !== previous,
  )
  await compare(top + 360, 'remounted paths agree')
}

function listSnapshot() {
  const list = required('virtual-changes-list') as ListView
  const native = list.nativeViewProtected
  let first = -1,
    top = 0,
    visible = 0
  if (isIOS) {
    const paths = native.indexPathsForVisibleRows
    visible = Number(paths?.count ?? 0)
    if (visible) {
      const path = paths.objectAtIndex(0)
      first = Number(path.row)
      top = Number(native.rectForRowAtIndexPath(path).origin.y - native.contentOffset.y)
    }
  } else {
    first = Number(native.getFirstVisiblePosition())
    visible = Number(native.getLastVisiblePosition()) - first + 1
    top = Number(native.getChildAt(0)?.getTop() ?? 0) / Utils.layout.getDisplayDensity()
  }
  const items = list.items as { id: number }[]
  const rows = views(list).filter((view) => /^virtual-row-/.test(view.id ?? ''))
  return {
    first,
    key: items[first]?.id,
    top,
    visible,
    realized: rows.length,
    ids: rows.map((view) => view.id),
  }
}
async function virtualChanges() {
  await navigate('/checks/virtual-changes', 'virtual-changes-list')
  tap('virtual-middle')
  await until(() => listSnapshot().key === 50 && !!find('virtual-draft-50')?.isLoaded, 'middle row')
  const field = views(required('virtual-draft-50')).find((view) => view instanceof TextField) as
    TextField | undefined
  if (!field) throw new Error('Missing row 50 TextField')
  field.text = 'retained draft'
  await until(
    () => text('virtual-changes-state').includes('|retained draft|'),
    'draft model update',
  )
  const anchor = listSnapshot()
  record('middle anchor starts at row 50', anchor, anchor.key === 50)
  for (const action of ['prepend', 'reverse', 'filter']) {
    tap(`virtual-${action}`)
    await wait(800)
    const after = listSnapshot()
    record(
      `${action} retains key and offset`,
      after,
      after.key === 50 && near(after.top, anchor.top, 2),
    )
    record(
      `${action} keeps realized views bounded`,
      after,
      after.realized > 0 && after.realized <= 24 && after.visible <= 6,
    )
    record(
      `${action} preserves the draft`,
      text('virtual-changes-state'),
      text('virtual-changes-state').includes('|retained draft|'),
    )
  }
  tap('virtual-last')
  await wait(200)
  tap('virtual-middle')
  await until(
    () => listSnapshot().key === 50 && !!find('virtual-draft-50')?.isLoaded,
    'recycled row 50',
  )
  const recycled = views(required('virtual-draft-50')).find(
    (view) => view instanceof TextField,
  ) as TextField
  record('recycling restores the logical draft', recycled.text, recycled.text === 'retained draft')
  const beforeRemoval = listSnapshot()
  tap('virtual-remove')
  await wait(800)
  const afterRemoval = listSnapshot()
  record(
    'removal preserves the neighboring anchor offset',
    afterRemoval,
    afterRemoval.key !== 50 &&
      near(afterRemoval.top, beforeRemoval.top, 2) &&
      afterRemoval.realized <= 24,
  )
  record(
    'removed record leaves the model',
    text('virtual-changes-state'),
    text('virtual-changes-state').startsWith('99|removed|'),
  )
  tap('virtual-hide')
  await until(() => !find('virtual-changes-list'), 'list disposal')
  record(
    'hiding releases realized rows',
    views().filter((view) => /^virtual-row-/.test(view.id ?? '')).length,
    !views().some((view) => /^virtual-row-/.test(view.id ?? '')),
  )
}

const exitRows = () =>
  views()
    .filter((view) => /^exit-card-/.test(view.id ?? ''))
    .map((view) => view.id)
const sameRows = (ids: number[]) =>
  JSON.stringify(exitRows()) === JSON.stringify(ids.map((id) => `exit-card-${id}`))
// The installed Jolt classes expose the number of actual window snapshot overlays.
function nativeExitCopies(): number {
  const globals = globalThis as typeof globalThis & {
    JoltSharedLayoutFlight?: { activeCount(): number }
    org?: { rafaelaugusto: { jolt: { SharedLayoutFlight: { activeCount(): number } } } }
  }
  const flight = isIOS
    ? globals.JoltSharedLayoutFlight
    : globals.org?.rafaelaugusto.jolt.SharedLayoutFlight
  if (!flight) throw new Error('The installed Jolt native layout flight class is unavailable.')
  return Number(flight.activeCount())
}
async function exits() {
  await navigate('/checks/portable', 'exit-list')
  await until(() => sameRows([1, 2, 3, 4]), 'initial exit rows')
  // Bring the static region into the viewport so native snapshot capture is exercised.
  const scroller = views().find((view) => view instanceof ScrollView) as ScrollView
  const offset = required('exit-list').getLocationRelativeTo(scroller)?.y ?? 0
  scroller.scrollToVerticalOffset(offset, false)
  await wait(100)
  const survivor = required('exit-card-3')
  const baselineCopies = nativeExitCopies()
  tap('exit-remove')
  await until(
    () => sameRows([2, 3, 4]) && nativeExitCopies() === baselineCopies + 1,
    'one real static exit copy after removing the original',
  )
  record(
    'one native exit copy while the survivor remains mounted',
    { before: baselineCopies, active: nativeExitCopies(), keys: exitRows() },
    required('exit-card-3') === survivor,
  )
  tap('exit-restore')
  await until(
    () => sameRows([1, 2, 3, 4]) && text('exit-status') === 'complete',
    'reinsertion completion',
  )
  record(
    'reinsertion keeps the surviving native view',
    required('exit-card-3') === survivor,
    required('exit-card-3') === survivor,
  )
  record(
    'reinsertion releases the old native copy',
    nativeExitCopies(),
    nativeExitCopies() === baselineCopies,
  )
  tap('exit-mix')
  await until(
    () => sameRows([5, 4, 3, 1]) && text('exit-status') === 'complete',
    'mixed mutation completion',
  )
  record(
    'one mutation inserts removes reorders and resizes',
    { ids: exitRows(), height: required('exit-card-1').getActualSize().height },
    sameRows([5, 4, 3, 1]) && near(required('exit-card-1').getActualSize().height, 112),
  )
  tap('exit-budget')
  tap('exit-remove')
  await until(() => sameRows([4, 3, 1]), 'tiny budget removes the original')
  record(
    'a one-pixel budget creates no native overlay',
    nativeExitCopies(),
    nativeExitCopies() === baselineCopies,
  )
  await until(
    () => sameRows([4, 3, 1]) && text('exit-status') === 'complete',
    'pixel budget fallback',
  )
  record('tiny snapshot budget still commits the model', exitRows(), sameRows([4, 3, 1]))
  tap('exit-budget')
  tap('exit-remove')
  await until(() => sameRows([3, 1]), 'interruptible removal')
  tap('exit-stop')
  await until(() => text('exit-status') === 'cancelled', 'explicit cancellation')
  record('cancel preserves the committed mutation', exitRows(), sameRows([3, 1]))
  configure({ reducedMotion: 'always' })
  tap('exit-restore')
  await until(
    () => sameRows([1, 2, 3, 4]) && text('exit-status') === 'complete',
    'reduced motion completion',
  )
  record('reduced motion reaches the final model', exitRows(), sameRows([1, 2, 3, 4]))
  configure({ reducedMotion: 'never' })
  tap('exit-remove')
  await until(
    () => sameRows([2, 3, 4]) && nativeExitCopies() > baselineCopies,
    'removal before suspension',
  )
  try {
    Application.notify({ eventName: Application.suspendEvent, object: Application })
    await until(() => nativeExitCopies() === baselineCopies, 'background cleanup')
    record(
      'application suspension releases the native exit without undoing the model',
      exitRows(),
      sameRows([2, 3, 4]),
    )
  } finally {
    Application.notify({ eventName: Application.resumeEvent, object: Application })
  }
  tap('exit-restore')
  await until(
    () => text('exit-status') === 'complete' && sameRows([1, 2, 3, 4]),
    'list active after resume',
  )
  const cached = required('exit-card-3')
  tap('exit-remove')
  await until(
    () => sameRows([2, 3, 4]) && nativeExitCopies() > baselineCopies,
    'removal before detach',
  )
  tap('exit-toggle')
  await until(() => !find('exit-list'), 'exit region disposal')
  record('region detach removes original views', exitRows(), exitRows().length === 0)
  tap('exit-toggle')
  await until(() => sameRows([2, 3, 4]), 'exit region remount')
  record(
    'KeepAlive preserves the surviving row instance and model',
    exitRows(),
    sameRows([2, 3, 4]) && required('exit-card-3') === cached,
  )
  record(
    'no native exit overlay remains after remount',
    nativeExitCopies(),
    nativeExitCopies() === baselineCopies,
  )
}

type CombinedState = {
  generation: number
  a: number | null
  b: number | null
  total: number | null
  position: number | null
  scale: number | null
  directSpeed: number
  doubledSpeed: number | null
  paused: boolean
  moving: boolean
  inputDisposed: boolean
  totalDisposed: boolean
  followerDisposed: boolean
  staleRejected: boolean
}
const combined = () => JSON.parse(text('combined-state') || '{}') as CombinedState
async function readCombined() {
  tap('combined-read')
  await wait(30)
  return combined()
}
async function settled(value: number) {
  await until(() => {
    tap('combined-read')
    const state = combined()
    return !state.moving && state.position !== null && near(state.position, value, 0.1)
  }, `spring settles at ${value}`)
  const state = await readCombined(),
    presentation = pose('combined-surface')
  record(
    `spring binds ${value} to the native presentation`,
    { state, presentation },
    near(presentation.x, value, 0.2),
  )
}
async function combinedValues() {
  await navigate('/checks/combined-values', 'combined-surface')
  await until(() => combined().generation === 1, 'initial combined graph')
  await settled(20)
  for (const interrupt of ['pause', 'background'] as const) {
    tap('combined-a')
    await until(() => {
      tap('combined-read')
      return Math.abs(combined().directSpeed) > 1
    }, 'retargeted spring is moving')
    if (interrupt === 'pause') tap('combined-pause')
    else Application.notify({ eventName: Application.suspendEvent, object: Application })
    let held: CombinedState
    let still: CombinedState
    try {
      held = await readCombined()
      await wait(90)
      still = await readCombined()
    } finally {
      if (interrupt === 'pause') tap('combined-resume')
      else Application.notify({ eventName: Application.resumeEvent, object: Application })
    }
    const resumed = await readCombined()
    record(
      `${interrupt} freezes position and direct/derived velocity; resume retains momentum`,
      { held, still, resumed },
      held.directSpeed === 0 &&
        held.doubledSpeed === 0 &&
        still.directSpeed === 0 &&
        still.doubledSpeed === 0 &&
        still.position === held.position &&
        Math.abs(resumed.directSpeed) > 0 &&
        near(resumed.doubledSpeed ?? 0, resumed.directSpeed * 2, 0.002),
    )
  }
  tap('combined-pause')
  await wait(50)
  const held = pose('combined-surface').x
  tap('combined-retarget')
  await wait(200)
  let state = await readCombined()
  record(
    'pause retains presentation while inputs retarget',
    { state, held, actual: pose('combined-surface').x },
    state.paused && state.total === 40 && near(pose('combined-surface').x, held, 0.1),
  )
  tap('combined-resume')
  await settled(40)
  tap('combined-b')
  await settled(35)
  tap('combined-dispose-graph')
  await wait(50)
  state = await readCombined()
  record(
    'graph disposal releases dependents and borrows inputs',
    state,
    state.totalDisposed && state.followerDisposed && !state.inputDisposed,
  )
  tap('combined-a')
  tap('combined-scale')
  await wait(80)
  state = await readCombined()
  record(
    'unrelated inputs and scale remain owned',
    { state, pose: pose('combined-surface') },
    state.a === 140 && state.scale === 1.08 && near(pose('combined-surface').scale, 1.08, 0.01),
  )
  const previous = required('combined-surface')
  tap('combined-toggle')
  await until(() => !find('combined-surface'), 'combined surface disposal')
  tap('combined-toggle')
  await until(
    () => !!find('combined-surface')?.isLoaded && combined().generation === 2,
    'fresh combined graph',
  )
  await settled(20)
  tap('combined-stale')
  await wait(30)
  state = combined()
  record(
    'remount invalidates old handles',
    state,
    state.staleRejected && required('combined-surface') !== previous,
  )
  tap('combined-dispose-input')
  await wait(50)
  state = await readCombined()
  record(
    'input disposal invalidates its derived graph only',
    state,
    state.inputDisposed && state.totalDisposed && state.followerDisposed && state.b === 20,
  )
}

async function horizontalSort() {
  await navigate('/components/sortable-list', 'sort-orientation')
  tap('sort-orientation')
  await until(() => !!find('sort-direction')?.isLoaded, 'horizontal list')
  const named = (...names: string[]) =>
    views().find((view) => names.includes(view.accessibilityLabel ?? ''))
  for (const direction of ['ltr', 'rtl']) {
    if (direction === 'rtl') tap('sort-direction')
    const positions = () =>
      ['morning', 'coast'].map((key) => find('sort-track-' + key)?.getLocationOnScreen())
    await until(() => {
      const [a, b] = positions()
      return !!a && !!b && Math.abs(a.y - b.y) < 2 && (direction === 'ltr' ? a.x < b.x : a.x > b.x)
    }, `horizontal ${direction} row geometry`).catch((error) => {
      throw new Error(
        String(error) +
          JSON.stringify({
            positions: positions(),
            labels: views()
              .map((v) => v.accessibilityLabel)
              .filter(Boolean)
              .slice(0, 45),
          }),
      )
    })
    const rowGeometry = positions()
    const move = named('Move later: Morning light', 'Mover para depois: Morning light')
    if (!move) throw new Error('Missing logical move action')
    tapView(move)
    await until(() => text('sort-order') === 'coast,morning,blue,home', 'logical forward move')
    record(
      `horizontal ${direction} preserves key order`,
      { rowGeometry, order: text('sort-order') },
      true,
    )
    const previous = named('Move earlier: Morning light', 'Mover para antes: Morning light')!
    tapView(previous)
    await until(() => text('sort-order') === 'morning,coast,blue,home', 'logical back move')
  }
}

async function focusedList() {
  await navigate('/checks/portable', 'portable-row-1')
  const host = required('portable-list')
  const row = required('portable-row-1')
  const editor = views(row).find((view) => view instanceof TextField) as TextField
  if (!editor) throw new Error('The mounted row has no native draft editor')
  const native = row.nativeViewProtected
  const hasFocus = () => (isIOS ? Boolean(editor.ios.isFirstResponder) : editor.android.hasFocus())
  const density = Utils.layout.getDisplayDensity()
  editor.focus()
  await until(hasFocus, 'native editor focus')
  editor.text = 'Retained draft'
  const rect = (rtl: boolean) => {
    if (isIOS) {
      const layer = native.layer.presentationLayer() ?? native.layer
      const frame = layer.frame
      return {
        top: frame.origin.y,
        start: frame.origin.x + (rtl ? frame.size.width : 0),
        height: frame.size.height,
      }
    }
    return {
      top: (native.getTop() + native.getTranslationY()) / density,
      start: ((rtl ? native.getRight() : native.getLeft()) + native.getTranslationX()) / density,
      height: native.getHeight() / density,
    }
  }
  for (const rtl of [false, true]) {
    // NativeScript layouts may explicitly resolve their own direction. Apply the
    // tested locale to the participating views and verify the native result.
    for (const view of [host, row, required('portable-row-2')]) {
      if (isIOS) view.ios.semanticContentAttribute = rtl ? 4 : 3
      else view.android.setLayoutDirection(rtl ? 1 : 0)
    }
    await until(
      () =>
        (isIOS ? native.effectiveUserInterfaceLayoutDirection : native.getLayoutDirection()) ===
        Number(rtl),
      'resolved layout direction',
    )
    await wait(180)
    const start = rect(rtl)
    tap('portable-grow')
    const frames = []
    for (let i = 0; i < 36; i++) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      frames.push({
        rect: rect(rtl),
        movingNeighbor: pose('portable-row-2').y,
        focused: hasFocus(),
      })
    }
    const keys = views(host)
      .filter((view) => view.id?.startsWith('portable-row-'))
      .map((view) => view.id)
    const peakTop = Math.max(...frames.map((frame) => Math.abs(frame.rect.top - start.top)))
    const peakStart = Math.max(...frames.map((frame) => Math.abs(frame.rect.start - start.start)))
    const peerTravel = Math.max(...frames.map((frame) => Math.abs(frame.movingNeighbor)))
    const growth = rect(rtl).height - start.height
    record(
      rtl ? 'RTL focused growth' : 'LTR focused growth',
      { keys, peakTop, peakStart, peerTravel, growth, frames: frames.length, draft: editor.text },
      keys.join(',') ===
        'portable-row-1,portable-row-5,portable-row-2,portable-row-3,portable-row-4' &&
        peakTop < 1 &&
        peakStart < 1 &&
        peerTravel > 8 &&
        growth > 10 &&
        editor.text === 'Retained draft' &&
        frames.every((frame) => frame.focused) &&
        required('portable-row-1') === row,
    )
    tap('portable-grow')
    await until(
      () => text('portable-list-status') === 'complete' && !find('portable-row-5'),
      'list restored',
    )
  }
}

async function seekableScene() {
  await navigate('/checks/seekable-scene', 'scene-cover')
  const state = () => JSON.parse(text('scene-state') || '{}')
  const seek = async (control: string, x: number, value: number, opacity: number) => {
    tap(control)
    await until(
      () =>
        near(pose('scene-cover').x, x, 0.2) &&
        near(pose('scene-stamp').opacity, opacity, 0.02) &&
        near(state().value, value, 0.001),
      control + ' presentation',
    )
    record(
      control,
      { x: pose('scene-cover').x, value: state().value, opacity: pose('scene-stamp').opacity },
      true,
    )
  }
  await seek('scene-end', 36, 1, 1)
  await seek('scene-start', -36, 0, 0.4)
  await seek('scene-mid', 0, 0.5, 0.7)
  tap('scene-play')
  await wait(100)
  tap('scene-pause')
  await wait(50)
  record(
    'play then pause',
    state(),
    state().paused && state().progress > 0.5 && state().progress < 1,
  )
  tap('scene-takeover')
  await seek('scene-end', 9, 0.2, 1)
  await seek('scene-start', 9, 0.2, 0.4)
  tap('scene-toggle')
  await until(() => !find('scene-cover'), 'scene detached')
  tap('scene-toggle')
  await until(() => state().generation === 2, 'new independent scene')
  tap('scene-stale')
  await until(() => text('scene-state') === 'released', 'stale scene rejected')
  configure({ reducedMotion: 'always' })
  tap('scene-toggle')
  await until(() => !find('scene-cover'), 'scene detached before reduced motion')
  tap('scene-toggle')
  await until(() => state().generation === 3, 'reduced scene mounted')
  await seek('scene-start', 36, 0, 0.4)
  await seek('scene-mid', 36, 0.5, 0.7)
  await seek('scene-end', 36, 1, 1)
}

async function run() {
  save()
  configure({ reducedMotion: 'never' })
  for (const [name, check] of [
    ['scroll execution', scrollExecution],
    ['virtual changes', virtualChanges],
    ['list exits', exits],
    ['combined values', combinedValues],
    ['horizontal reorder', horizontalSort],
    ['seekable scene', seekableScene],
    ['focused list', focusedList],
  ] as const) {
    active = name
    deadline = Date.now() + 45_000
    save()
    try {
      await check()
    } catch (error) {
      recordError(error)
    }
    configure({ reducedMotion: 'never' })
  }
  active = 'route cleanup'
  deadline = Date.now() + 10_000
  const { router } = require('./router') as typeof import('./router')
  await router.replace('/components/button')
  await until(() => !find('combined-surface') && !find('exit-list'), 'route cleanup')
  record(
    'navigation releases the tested presentations',
    views().filter((view) => /^(combined|exit|virtual-row|scroll-check)-/.test(view.id ?? ''))
      .length,
    !views().some((view) => /^(combined|exit|virtual-row|scroll-check)-/.test(view.id ?? '')),
  )
}
// Let NativeScript-Vue finish mounting its initial Frame before observing or navigating it.
setTimeout(() => {
  void run()
    .catch(recordError)
    .finally(() => {
      configure({ reducedMotion: 'user' })
      done = true
      active = 'complete'
      save()
    })
}, 0)
