import {
  Application,
  Button,
  Frame,
  GestureTypes,
  Label,
  isAndroid,
  isIOS,
  knownFolders,
  type View,
} from '@nativescript/core'

const samples: { name: string; value: unknown }[] = []
const failures: string[] = []
export function recordError(error: unknown) {
  failures.push(String((error as Error)?.stack ?? error))
}
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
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
const text = (id: string) => (find(id) as { text?: string } | undefined)?.text ?? ''
const named = (label: string) => views().find((view) => view.accessibilityLabel === label)
const starting = (label: string) =>
  views().find((view) => view.accessibilityRole && view.accessibilityLabel?.startsWith(label))
const pane = (label: 'Messages' | 'Message') => named(label)
const shown = (label: 'Messages' | 'Message') => pane(label)?.visibility === 'visible'
function tap(view: View | undefined) {
  if (!view) throw new Error(`Missing control; labels: ${labels()}`)
  const observers = view instanceof Button ? [] : (view.getGestureObservers(GestureTypes.tap) ?? [])
  if (observers.length)
    observers.forEach((observer) =>
      observer.callback.call(observer.context, {
        eventName: 'tap',
        object: view,
        getX: () => 0,
        getY: () => 0,
      } as never),
    )
  else view.notify({ eventName: 'tap', object: view })
}
const labels = () =>
  views()
    .map((view) => view.accessibilityLabel)
    .filter(Boolean)
    .join(' | ')
function record(name: string, value: unknown, valid: boolean) {
  samples.push({ name, value })
  if (!valid) failures.push(name)
}
async function waitFor(check: () => boolean, description: string) {
  for (let n = 0; n < 120; n++) {
    if (check()) return
    await delay(50)
  }
  throw new Error(`Timed out waiting for ${description}; labels: ${labels()}`)
}
const editor = () =>
  views().find(
    (view) => view.accessibilityLabel === 'Reply' && 'text' in view && view.typeName !== 'Label',
  ) as (View & { text: string }) | undefined

async function run() {
  await waitFor(() => !!find('list-detail-wide'), 'the check page')
  tap(find('list-detail-wide'))
  await waitFor(() => shown('Messages') && shown('Message'), 'side by side')
  record('a wide box shows list and detail side by side', text('list-detail-status'), true)

  tap(starting('Notes from the river trip'))
  await waitFor(() => !!find('list-detail-body'), 'the loaded detail')
  const field = editor()
  if (!field) throw new Error('No reply editor')
  field.text = 'Kept across layouts'
  field.notify({ eventName: 'textChange', object: field, value: field.text } as never)
  await delay(100)

  tap(find('list-detail-narrow'))
  await waitFor(() => !shown('Messages') && shown('Message'), 'one pane')
  record(
    'a narrow box hides the list and keeps the same editor and its draft',
    { text: editor()?.text, status: text('list-detail-status') },
    editor() === field &&
      field.text === 'Kept across layouts' &&
      text('list-detail-status').startsWith('Requests 1 ') &&
      pane('Messages')?.isUserInteractionEnabled === false,
  )
  record('a stack shows Back', !!named('Back'), !!named('Back'))
  record(
    'the detail heading is announced as a header',
    find('list-detail-subject')?.accessibilityRole,
    find('list-detail-subject')?.accessibilityRole === 'header',
  )

  tap(find('list-detail-wide'))
  await waitFor(() => shown('Messages') && shown('Message'), 'side by side again')
  record(
    'back to wide, the same detail is still mounted once',
    text('list-detail-status'),
    editor() === field && text('list-detail-status').startsWith('Requests 1 '),
  )

  tap(find('list-detail-narrow'))
  await waitFor(() => !shown('Messages'), 'one pane again')
  if (isAndroid) {
    const event = {
      eventName: Application.android.activityBackPressedEvent,
      object: Application.android,
      activity: Application.android.foregroundActivity,
      cancel: false,
    }
    Application.android.notify(event as never)
    await waitFor(() => shown('Messages') && !shown('Message'), 'the list after system back')
    record('Android back closes the detail and is consumed', event.cancel, event.cancel === true)
    const again = {
      eventName: Application.android.activityBackPressedEvent,
      object: Application.android,
      activity: Application.android.foregroundActivity,
      cancel: false,
    }
    Application.android.notify(again as never)
    record('with the list shown, back is left to the app', again.cancel, again.cancel === false)
    tap(starting('Notes from the river trip'))
    await waitFor(() => !shown('Messages') && shown('Message'), 'the detail again')
  }
  tap(named('Back'))
  await waitFor(() => shown('Messages') && !shown('Message'), 'the list after Back')
  record('Back shows the list and hides the detail', text('list-detail-status'), true)

  tap(starting('A slower morning'))
  await waitFor(() => !!find('list-detail-body'), 'the second detail')
  const second = editor()!
  second.text = 'Half a thought'
  second.notify({ eventName: 'textChange', object: second, value: second.text } as never)
  await delay(100)
  tap(named('Discard'))
  const dialogTitle = () =>
    views().find((view) => view instanceof Label && view.text === 'Discard this reply?')
  await waitFor(() => !!dialogTitle(), 'the dialog')
  tap(find('list-detail-wide'))
  await delay(400)
  record(
    'a dialog opened from the detail stays open across the layout change',
    !!dialogTitle(),
    !!dialogTitle() && editor()?.text === 'Half a thought',
  )
  tap(named('Keep writing'))
  await delay(400)

  tap(find('list-detail-direction'))
  await delay(300)
  const list = pane('Messages')!.getLocationInWindow()
  const detail = pane('Message')!.getLocationInWindow()
  record('right to left puts the list on the right', { list, detail }, list.x > detail.x)

  record(
    'finite native geometry',
    views().length,
    views().every((view) => {
      const size = view.getActualSize()
      return Number.isFinite(size.width) && Number.isFinite(size.height)
    }),
  )
}

void (async () => {
  try {
    await run()
  } catch (error) {
    recordError(error)
  }
  const report = { platform: isIOS ? 'ios' : 'android', done: true, samples, failures }
  await knownFolders
    .documents()
    .getFile('list-detail-check.json')
    .writeText(JSON.stringify(report, null, 2))
  console.log('MAVIS_LIST_DETAIL_CHECK', JSON.stringify(report))
})()
