import {
  Application,
  Button,
  File,
  Frame,
  GestureTypes,
  Label,
  ListView,
  Screen,
  TextField,
  Utils,
  View,
  isIOS,
  knownFolders,
  path,
} from '@nativescript/core'

// Direct NativeScript events and native list geometry, not OS touch replay.
const samples: { name: string; value: unknown; valid: boolean }[] = []
const failures: string[] = []
const startedAt = new Date().toISOString()
let active = 'startup'
let deadline = Date.now() + 15_000
let done = false
function save() {
  knownFolders
    .documents()
    .getFile('virtual-feed-check.json')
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
  if (Date.now() > deadline) throw new Error('Case exceeded its deadline')
  await new Promise<void>((resolve) => setTimeout(resolve, ms))
}
async function until(predicate: () => boolean, name: string, timeout = 6000) {
  const end = Math.min(deadline, Date.now() + timeout)
  while (Date.now() < end) {
    if (predicate()) return
    await wait(50)
  }
  throw new Error(`Timed out: ${name}; state=${text('virtual-feed-state')}`)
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
  const view = required(id)
  const taps = view.getGestureObservers(GestureTypes.tap) ?? []
  if (!(view instanceof Button) && taps.length)
    for (const tap of taps)
      tap.callback.call(tap.context, { eventName: 'tap', object: view } as never)
  else view.notify({ eventName: 'tap', object: view })
}
const list = () => required('virtual-feed') as ListView & { measuredHeights?: Map<string, number> }

/** The first row on screen, its distance from the list's top and the rows that exist. */
function snapshot() {
  const view = list()
  const native = view.nativeViewProtected
  const items = view.items as { id: number }[]
  const rows: { key: number; top: number; height: number }[] = []
  if (isIOS) {
    const paths = native.indexPathsForVisibleRows
    for (let index = 0; index < Number(paths?.count ?? 0); index++) {
      const path = paths.objectAtIndex(index)
      const rect = native.rectForRowAtIndexPath(path)
      rows.push({
        key: items[Number(path.row)]!.id,
        top: Number(rect.origin.y - native.contentOffset.y),
        height: Number(rect.size.height),
      })
    }
  } else {
    const density = Utils.layout.getDisplayDensity()
    const first = Number(native.getFirstVisiblePosition())
    for (let index = 0; index < Number(native.getChildCount()); index++) {
      const child = native.getChildAt(index)
      rows.push({
        key: items[first + index]?.id ?? Number.NaN,
        top: Number(child.getTop()) / density,
        height: Number(child.getHeight()) / density,
      })
    }
  }
  const visible = rows.filter((row) => row.top + row.height > 0.5)
  return {
    key: visible[0]?.key,
    top: Math.round(visible[0]?.top ?? 0),
    visible: visible.length,
    realized: views(view).filter((child) => /^feed-row-/.test(child.id ?? '')).length,
    cached: view.measuredHeights?.size ?? 0,
    heights: new Set(visible.map((row) => Math.round(row.height))).size,
    // Each row starts where the one above it ends.
    stacked: visible.every(
      (row, index) =>
        !index || Math.abs(row.top - visible[index - 1]!.top - visible[index - 1]!.height) < 1,
    ),
  }
}
const near = (a: number, b: number, tolerance = 1) => Math.abs(a - b) <= tolerance
/** Scrolls by a number of DIPs as a user's drag would, through the native view. */
function scrollBy(delta: number) {
  const native = list().nativeViewProtected
  if (isIOS) {
    const offset = native.contentOffset
    native.setContentOffsetAnimated(CGPointMake(offset.x, offset.y + delta), false)
  } else native.scrollListBy(Math.round(delta * Utils.layout.getDisplayDensity()))
}

declare const __VIRTUAL_FEED_READER__: boolean

async function open() {
  const { router } = require('./router') as typeof import('./router')
  await router.replace(
    __VIRTUAL_FEED_READER__ ? '/checks/virtual-feed/reader' : '/checks/virtual-feed',
  )
  await until(() => !!find('virtual-feed')?.isLoaded, 'feed loaded', 12_000)
  await until(() => snapshot().visible > 0, 'first rows')
  const start = snapshot()
  record('starts at the first post with rows of different heights', start, start.key === 0)
  record('realizes only the rows around the viewport', start, start.realized <= start.visible + 8)
}
async function jumps() {
  for (const align of ['start', 'center', 'end'] as const) {
    tap(`feed-jump-${align}`)
    await until(
      () => views(list()).some((view) => view.id === 'feed-row-7777'),
      `row 7777 ${align}`,
    )
    await wait(700)
    const native = list().nativeViewProtected
    const at = snapshot()
    let edge = Number.NaN
    if (isIOS) {
      const index = (list().items as { id: number }[]).findIndex((item) => item.id === 7777)
      const rect = native.rectForRowAtIndexPath(NSIndexPath.indexPathForRowInSection(index, 0))
      const inset = native.adjustedContentInset
      const top = Number(rect.origin.y - native.contentOffset.y - inset.top)
      const height = Number(native.bounds.size.height - inset.top - inset.bottom)
      edge =
        align === 'start'
          ? top
          : align === 'end'
            ? top + Number(rect.size.height) - height
            : top + Number(rect.size.height) / 2 - height / 2
    } else {
      const density = Utils.layout.getDisplayDensity()
      const index = (list().items as { id: number }[]).findIndex((item) => item.id === 7777)
      const child = native.getChildAt(index - Number(native.getFirstVisiblePosition()))
      const top = Number(child?.getTop() ?? Number.NaN) / density
      const size = Number(child?.getHeight() ?? Number.NaN) / density
      const height = Number(native.getHeight()) / density
      edge =
        align === 'start'
          ? top
          : align === 'end'
            ? top + size - height
            : top + size / 2 - height / 2
    }
    record(`scrollToKey aligns 7777 at the ${align}`, { edge, at }, near(edge, 0, 2))
  }
  const before = snapshot()
  tap('feed-jump-missing')
  await wait(300)
  record(
    'a missing key is refused and does not scroll',
    { state: text('virtual-feed-state'), before, after: snapshot() },
    text('virtual-feed-state').includes('-99999:start:false') && snapshot().key === before.key,
  )
}
async function anchoring() {
  tap('feed-jump-start')
  await until(() => snapshot().key === 7777, 'reading row 7777')
  await wait(500)
  scrollBy(37)
  await wait(500)
  const reading = snapshot()
  record('reads 7777 with part of it scrolled away', reading, reading.key === 7777)
  for (const action of ['prepend', 'remove-top', 'reorder-top', 'rapid', 'filter']) {
    tap(`feed-${action}`)
    await wait(action === 'rapid' ? 1200 : 700)
    const after = snapshot()
    record(
      `${action} above keeps the row being read and its offset`,
      { reading, after },
      after.key === reading.key && near(after.top, reading.top, 2),
    )
  }
  for (const toggle of ['feed-large', 'feed-narrow', 'feed-large', 'feed-narrow']) {
    const before = snapshot()
    tap(toggle)
    await wait(900)
    const after = snapshot()
    record(
      `${toggle} keeps the row being read`,
      { before, after },
      after.key === before.key && near(after.top, before.top, 2) && after.stacked,
    )
  }
  const before = snapshot()
  tap('feed-remove-anchor')
  await wait(800)
  const after = snapshot()
  record(
    'removing the row being read keeps a neighbour in its place',
    { before, after },
    after.key !== 7777 && after.key !== undefined && after.stacked,
  )
}
async function drafts() {
  tap('feed-reset')
  await wait(600)
  tap('feed-jump-start')
  await until(() => !!find('feed-expand-7778'), 'row 7778')
  tap('feed-expand-7778')
  await until(() => !!find('feed-reply-7778'), 'reply field')
  const field = views(required('feed-reply-7778')).find((view) => view instanceof TextField) as
    TextField | undefined
  if (!field) throw new Error('Missing reply TextField')
  field.text = 'kept by key'
  field.notify({ eventName: 'textChange', object: field, value: 'kept by key' } as never)
  await until(() => text('virtual-feed-state').endsWith('|kept by key'), 'draft in the page')
  if (field.isLoaded && field.nativeViewProtected) field.dismissSoftInput()
  // Far away, row 7778's view is recycled for other posts; the draft stays in the page by key.
  for (let step = 0; step < 10; step++) {
    scrollBy(2000)
    await wait(40)
  }
  await wait(600)
  // A detached editor may still be in the native reuse pool. Fill a viewport of short rows.
  tap('feed-notices')
  await until(() => snapshot().key === 9000 && snapshot().visible > 8, 'dense viewport')
  record('row 7778 is no longer realized', snapshot(), !find('feed-row-7778'))
  tap('feed-jump-start')
  await until(() => !!find('feed-reply-7778'), 'reply field again')
  const again = views(required('feed-reply-7778')).find((view) => view instanceof TextField) as
    TextField | undefined
  record(
    'the draft returns with its key in a recycled row',
    again?.text,
    again?.text === 'kept by key',
  )
  const others = views(list()).filter(
    (view) => /^feed-reply-/.test(view.id ?? '') && view.id !== 'feed-reply-7778',
  )
  record(
    'no other row shows the draft',
    others.map((view) => view.id),
    !others.length,
  )
}
async function bounds() {
  tap('feed-reset')
  await wait(600)
  for (let step = 0; step < 40; step++) {
    scrollBy(400)
    await wait(40)
  }
  await wait(600)
  const far = snapshot()
  record('fast scrolling keeps realized rows bounded', far, far.realized <= far.visible + 8)
  record('heights are cached for at most the rows seen', far, far.cached <= 400)
  const rest = snapshot()
  await wait(1000)
  record('a resting list does not move', { rest, after: snapshot() }, snapshot().top === rest.top)
}
async function lifecycle() {
  tap('feed-hide')
  await until(() => !find('virtual-feed'), 'list removed')
  record(
    'hiding the list removes its rows',
    views().filter((view) => /^feed-row-/.test(view.id ?? '')).length,
    !views().some((view) => /^feed-row-/.test(view.id ?? '')),
  )
  tap('feed-hide')
  await until(() => !!find('virtual-feed')?.isLoaded, 'list shown again')
  await until(() => snapshot().visible > 0, 'rows shown again')
  record('the list comes back at the first post', snapshot(), snapshot().key === 0)
  Application.notify({ eventName: Application.suspendEvent, object: Application } as never)
  Application.notify({ eventName: Application.resumeEvent, object: Application } as never)
  await wait(400)
  record('suspend and resume keep the reading position', snapshot(), snapshot().key === 0)
}

async function fixedRows() {
  const { router } = require('./router') as typeof import('./router')
  await router.replace('/checks/steps')
  await until(() => !!find('steps-list')?.isLoaded, 'fixed list', 12000)
  const view = required('steps-list') as ListView
  for (const count of [1000, 10000, 100000]) {
    const started = Date.now()
    tap('size-' + count)
    await until(() => view.items?.length === count, 'size ' + count)
    const loaded = Date.now()
    tap('steps-end')
    await until(() => !!find('level-' + (count - 1))?.isLoaded, 'last row ' + count)
    const realized = views(view).filter((child) => child.id?.startsWith('level-')).length
    record(
      'fixed rows ' + count,
      { loadMs: loaded - started, jumpMs: Date.now() - loaded, realized },
      realized > 0 && realized <= 16,
    )
  }
}
async function controls() {
  const slider = required('steps-single')
  tap('steps-set')
  await until(() => text('steps-state') === '70 / 30-90', 'preset')
  await wait(550)
  record(
    'platform adjustable slider with formatted value',
    slider.accessibilityValue,
    slider.accessibilityValue === '70 dB' && slider.accessibilityRole === 'adjustable',
  )
  const decorations = views().filter(
    (v) => v instanceof Label && / dB$/.test(v.text) && v.accessibilityHidden,
  )
  record(
    'three hidden value bubbles',
    decorations.map((v) => (v as Label).text),
    decorations.length >= 3,
  )
  const thumbs = views(required('steps-range')).filter(
    (v) => v.getGestureObservers(GestureTypes.pan)?.length,
  )
  const view = thumbs[0]!
  const pan = (state: number, deltaX: number) => {
    for (const listener of view.getGestureObservers(GestureTypes.pan) ?? [])
      listener.callback.call(listener.context, {
        eventName: 'pan',
        object: view,
        state,
        deltaX,
        deltaY: 0,
      } as never)
  }
  pan(1, 0)
  pan(2, 1000)
  await wait(400)
  record(
    'range handle stops at its neighbour',
    text('steps-state'),
    text('steps-state') === '70 / 90-90',
  )
  pan(3, 1000)
  tap('steps-open')
  await until(() => !!find('steps-expand')?.isLoaded, 'sheet loaded')
  await wait(800)
  const y = () => required('steps-panel').getLocationInWindow().y
  const initial = y()
  tap('steps-expand')
  await wait(800)
  record('non-dismissible sheet expands', { initial, expanded: y() }, initial - y() > 100)
  tap('steps-close')
  await until(() => !find('steps-expand'), 'close sheet')
  if (!File.exists(path.join(knownFolders.documents().path, 'sheet-pulls'))) return

  // The probe records actual layout. The host supplies two independent OS contacts.
  await wait(600)
  tap('steps-pulls')
  await until(() => text('steps-stop') === '100%', 'open full sheet')
  const screen = Screen.mainScreen
  const density = isIOS ? 1 : screen.scale
  async function pull(point: string) {
    await wait(900)
    const top = y()
    record(
      'pull from ' + point,
      {
        top,
        x: Math.round((screen.widthDIPs * density) / 2),
        // Stay inside the 24 DIP handle, below Android's system shade hit area.
        y: Math.round((top + 20) * density),
        end: Math.round(screen.heightDIPs * density * 0.94),
      },
      text('steps-stop') === point,
    )
    save()
    return top
  }
  const high = await pull('100%')
  await until(() => text('steps-stop') === '40%', 'first pull collapsed', 25000)
  const low = await pull('40%')
  record('first pull keeps the sheet open at its lowest stop', { high, low }, low - high > 100)
  await until(() => !find('steps-stop'), 'second pull dismissed', 20000)
  record('second pull closes the sheet', true, true)
}
async function run() {
  if (__VIRTUAL_FEED_READER__) {
    await open()
    // Wait for the first picture to settle before jumping to the reader fixture.
    await until(() => text('virtual-feed-state').split('|')[2] !== '0', 'initial picture')
    await wait(400)
    tap('reader-jump')
    await until(() => snapshot().key === 7777, 'reader start')
    await wait(500)
    tap('reader-prepend')
    await wait(600)
    const anchor = snapshot()
    record('assistive fixture is anchored after prepending', anchor, anchor.key === 7777)
    if (File.exists(path.join(knownFolders.documents().path, 'virtual-feed-keyboard'))) {
      deadline = Date.now() + 60000
      tap('reader-edit')
      await until(() => snapshot().key === 7778, 'editable row at top')
      await wait(500)
      tap('feed-expand-7778')
      const editor = () =>
        views(list()).find(
          (view): view is TextField =>
            view instanceof TextField &&
            view.accessibilityLabel === 'Reply to 7778' &&
            view.isLoaded &&
            (isIOS ? !!view.ios?.window : !!view.android?.isShown()),
        )
      await until(() => !!editor()?.getActualSize().height, 'visible keyed editor')
      const field = editor()!
      if (isIOS) {
        field.focus()
        await until(() => !!field.ios?.isFirstResponder, 'native editor focus')
      }
      const position = field.getLocationOnScreen()
      const size = field.getActualSize()
      const scale = isIOS ? 1 : Utils.layout.getDisplayDensity()
      record(
        'ready for keyboard input',
        {
          label: field.accessibilityLabel,
          x: Math.round((position.x + size.width / 2) * scale),
          y: Math.round((position.y + size.height / 2) * scale),
        },
        size.height > 0 && size.width > 0,
      )
      await until(() => text('virtual-feed-state').endsWith('|Reply427'), 'keyboard input', 35000)
      tap('reader-prepend')
      await wait(500)
      record(
        'keyboard draft stays with post 7778 after another prepend',
        editor()?.text,
        editor()?.text === 'Reply427',
      )
    }
    return
  }

  for (const [name, check] of [
    ['open', open],
    ['scroll to key', jumps],
    ['anchoring', anchoring],
    ['drafts', drafts],
    ['bounds', bounds],
    ['lifecycle', lifecycle],
    ['fixed rows', fixedRows],
    ['controls', controls],
  ] as const) {
    active = name
    deadline = Date.now() + 60_000
    save()
    try {
      await check()
    } catch (error) {
      recordError(error)
    }
  }
}
// Let NativeScript-Vue finish mounting its initial Frame before navigating it.
setTimeout(() => {
  void run()
    .catch(recordError)
    .finally(() => {
      done = true
      active = 'complete'
      save()
    })
}, 0)
