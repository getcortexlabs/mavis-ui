import {
  Frame,
  GestureTypes,
  Switch,
  TextField,
  View,
  isIOS,
  knownFolders,
} from '@nativescript/core'
import { nextTick } from 'nativescript-vue'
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
const named = (name: string) => views().find((view) => view.accessibilityLabel === name)
const shown = (value: string) => views().some((view) => (view as { text?: string }).text === value)
const field = (label: string) =>
  views().find((view) => view instanceof TextField && view.accessibilityLabel === label) as
    TextField | undefined
function tap(view: View | undefined) {
  if (!view) throw new Error('Missing native control')
  const observers = view.getGestureObservers(GestureTypes.tap) ?? []
  if (observers.length)
    observers.forEach((observer) =>
      observer.callback.call(observer.context, { eventName: 'tap', object: view } as never),
    )
  else view.notify({ eventName: 'tap', object: view })
}
function record(name: string, value: unknown, valid: boolean) {
  samples.push({ name, value })
  if (!valid) failures.push(name)
}
async function waitFor(check: () => boolean, what: string) {
  for (let n = 0; n < 120; n++) {
    if (check()) return
    await delay(50)
  }
  throw new Error(`Timed out waiting for ${what}`)
}
async function type(label: string, value: string, submit = true) {
  await waitFor(() => !!field(label), `editor ${label}`)
  const editor = field(label)!
  editor.text = value
  await nextTick()
  if (submit) editor.notify({ eventName: 'returnPress', object: editor })
  await delay(150)
  return editor
}
function toggle(label: string, value: boolean) {
  const control = views().find(
    (view) => view instanceof Switch && view.accessibilityLabel === label,
  ) as Switch | undefined
  if (!control) throw new Error(`Missing switch ${label}`)
  control.checked = value
}
async function run() {
  await waitFor(() => !!find('orders-outcome')?.isLoaded, 'the orders screen')
  await delay(500)
  tap(named('Ana Lima'))
  await waitFor(() => !!field('Customer, Order 1041'), 'customer editor')
  const editor = field('Customer, Order 1041')!
  await delay(250)
  record(
    'a tap opens the editor with the keyboard on it',
    isIOS ? editor.ios?.isFirstResponder : editor.android?.hasFocus(),
    !!(isIOS ? editor.ios?.isFirstResponder : editor.android?.hasFocus()),
  )
  await type('Customer, Order 1041', 'Ana Lima Souza')
  await waitFor(() => text('orders-outcome').endsWith('saved'), 'saved customer')
  record(
    'return commits and the cell shows the stored value',
    text('orders-outcome'),
    !field('Customer, Order 1041') && !!named('Ana Lima Souza'),
  )

  tap(named('$128.50'))
  await type('Total, Order 1041', '9000')
  await waitFor(() => text('orders-outcome').endsWith('rejected'), 'rejected total')
  record(
    'a rejected total keeps the draft and says why',
    field('Total, Order 1041')?.text,
    field('Total, Order 1041')?.text === '9000' && shown('Totals above 5,000 need approval.'),
  )
  tap(named('Cancel'))
  await waitFor(() => !field('Total, Order 1041'), 'cancelled total')
  record('cancel leaves the stored total', !!named('$128.50'), !!named('$128.50'))

  toggle('Drop the next save', true)
  await nextTick()
  tap(named('Bruno Costa'))
  await type('Customer, Order 1042', 'Bruno C.')
  await waitFor(() => text('orders-outcome').endsWith('failed'), 'failed save')
  record(
    'a dropped save offers retry and keeps the draft',
    field('Customer, Order 1042')?.text,
    field('Customer, Order 1042')?.text === 'Bruno C.' && !!named('Retry'),
  )
  tap(named('Retry'))
  await waitFor(() => text('orders-outcome').endsWith('saved'), 'retried save')
  record('retry stores the same draft', !!named('Bruno C.'), !!named('Bruno C.'))

  toggle('Slow saves', true)
  await nextTick()
  tap(named('Elisa Prado'))
  const slow = await type('Customer, Order 1045', 'Elisa P.')
  record(
    'a slow save shows its busy state and refuses a second commit',
    { editable: slow.editable, saving: shown('Saving') },
    slow.editable === false && shown('Saving'),
  )
  slow.notify({ eventName: 'returnPress', object: slow })
  await waitFor(() => text('orders-outcome') === '1045 · Customer · saved', 'slow save')
  record('one slow save lands once', text('orders-outcome'), !!named('Elisa P.'))
  toggle('Slow saves', false)

  tap(named('$128.50'))
  await waitFor(() => !!field('Total, Order 1041'), 'total editor')
  tap(named('Update from the warehouse'))
  await waitFor(() => field('Total, Order 1041')?.text === '138.5', 'followed update')
  record('an untouched draft follows an outside update', field('Total, Order 1041')?.text, true)
  await type('Total, Order 1041', '140', false)
  tap(named('Update from the warehouse'))
  await waitFor(() => shown('Changed elsewhere: 148.5'), 'conflict note')
  record(
    'a draft with work in it stays and notes the change',
    field('Total, Order 1041')?.text,
    field('Total, Order 1041')?.text === '140',
  )
  tap(named('Cancel'))
  await delay(200)

  tap(named('$56.25'))
  await type('Total, Order 1044', '60', false)
  tap(named('Archive delivered'))
  await delay(400)
  record(
    'archiving a row drops its editor and draft',
    !!field('Total, Order 1044'),
    !field('Total, Order 1044') && !named('$56.25'),
  )
  record(
    'all native views retain finite geometry',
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
    .getFile('orders-check.json')
    .writeText(JSON.stringify(report, null, 2))
  console.log('MAVIS_ORDERS_CHECK', JSON.stringify(report))
})()
