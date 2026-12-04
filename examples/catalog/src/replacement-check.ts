import {
  File,
  Frame,
  GestureTypes,
  Image,
  Label,
  LayoutBase,
  ScrollView,
  View,
  knownFolders,
  path,
} from '@nativescript/core'
import { configure, reducedMotion } from '@rafaelaugusto/jolt'
const folder = knownFolders.documents()
const request = path.join(folder.path, 'replacement-check-request.json')
const options: { capture?: boolean; reduced?: boolean } = File.exists(request)
  ? JSON.parse(File.fromPath(request).readTextSync())
  : {}
const samples: { name: string; value: unknown }[] = []
const errors: string[] = []
function save(done = false) {
  folder.getFile('replacement-check.json').writeTextSync(JSON.stringify({ done, samples, errors }))
}
export function recordError(error: unknown) {
  errors.push(String((error as Error)?.stack ?? error))
  save()
}
function check(name: string, success: boolean, value: unknown) {
  samples.push({ name, value })
  if (!success) errors.push(name)
  save()
}
function tree(root: View | undefined = Frame.topmost()?.currentPage): View[] {
  if (!root) return []
  const found = [root]
  root.eachChildView((child) => {
    found.push(...tree(child))
    return true
  })
  return found
}
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
async function until<T>(read: () => T | undefined) {
  for (let index = 0; index < 120; index++) {
    const value = read()
    if (value) return value
    await wait(100)
  }
  throw new Error('Timed out waiting for the catalog view')
}
function control(label: RegExp) {
  return tree().find(
    (view) => label.test(view.accessibilityLabel || '') && view.isLoaded && view.isEnabled,
  )
}
function tap(view: View) {
  const gestures = view.getGestureObservers(GestureTypes.tap)
  if (gestures?.length)
    for (const tap of gestures)
      tap.callback.call(tap.context, { eventName: 'tap', object: view } as never)
  else view.notify({ eventName: 'tap', object: view })
}

async function run() {
  if (options.reduced) configure({ reducedMotion: 'always' })
  const { router } = require('./router') as typeof import('./router')
  await router.replace('/checks/replacements')
  const byId = (id: string) => tree().find((v) => v.id === id && v.isLoaded)
  const text = (v: View) => (v instanceof Label ? String(v.text ?? '') : '')
  const photo = () =>
    tree(byId('replacement-image')).filter((v) => v instanceof Image && v.isLoaded && v.imageSource)
  const avatar = () =>
    tree(byId('replacement-avatar')).filter((v) => v instanceof Image && v.imageSource)
  const labels = () => tree().map(text)
  const update = await until(() => byId('replacement-change'))
  await until(() => (photo().length ? true : undefined))
  check(
    'motion preference matches the requested mode',
    !options.reduced || reducedMotion(),
    reducedMotion(),
  )
  await wait(options.capture ? 2300 : 200)
  tap(update)
  const next = await until(() => byId('replacement-content'))
  check('the arriving content is mounted as soon as the placeholder leaves', next.isLoaded, next.id)
  await until(() => (labels().includes('Add a caption') ? true : undefined))
  check(
    'field error is visible in the new state',
    labels().includes('Add a caption'),
    'Add a caption',
  )
  await until(() => (labels().includes('10') ? true : undefined))
  await wait(options.capture ? 1100 : 650)
  check(
    'the old helper is released',
    !labels().includes('Describe this photo'),
    labels().filter((x) => /caption|Describe/.test(x)),
  )
  check('the replacement leaves one decoded photo', photo().length === 1, photo().length)
  await until(() => avatar().length === 1 || undefined)
  check('the avatar shows its decoded photo', avatar().length === 1, avatar().length)
  check('the updated counter remains at ten', labels().includes('10'), '10')
  const trigger = await until(() => control(/^Actions$/))
  tap(trigger)
  await until(() => control(/^Save photo$/))
  await wait(options.capture ? 650 : 150)
  const panel = await until(() =>
    tree().find((view) => view.id === 'replacement-dial' && view instanceof ScrollView),
  )
  const panelX = panel.getLocationOnScreen().x
  const triggerX = trigger.getLocationOnScreen().x
  const triggerWidth = trigger.getActualSize().width
  check(
    'the action panel overlaps the visible trigger horizontally',
    Math.min(panelX + panel.getActualSize().width, triggerX + triggerWidth) -
      Math.max(panelX, triggerX) >=
      triggerWidth / 2,
    { panelX, triggerX, triggerWidth },
  )
  tap(await until(() => control(/^Save photo$/)))
  await wait(400)
  check('selecting the dial action dismisses the panel', !control(/^Save photo$/), 'Save photo')
  tap(update)
  await until(() => (labels().includes('Describe this photo') ? true : undefined))
  await wait(700)
  check(
    'reset restores the placeholder and clears the summary',
    !byId('replacement-content') && !labels().includes('Add a caption'),
    labels().filter((x) => /caption|Describe/.test(x)),
  )
  await until(() => avatar().length === 0 || undefined)
  check(
    'clearing the avatar releases the old photo and reveals the initials',
    tree(byId('replacement-avatar')).some((v) => text(v) === 'AR'),
    avatar().length,
  )
  // An actual ancestor scroll still dismisses the built-in popover.
  let ancestor = trigger.parent
  while (ancestor && !(ancestor instanceof ScrollView)) ancestor = ancestor.parent
  if (!(ancestor instanceof ScrollView) || !(ancestor.content instanceof LayoutBase))
    throw new Error('Missing scrollable catalog screen')
  const scroll = ancestor
  const content = ancestor.content
  const spacer = new Label()
  spacer.height = scroll.getActualSize().height
  content.addChild(spacer)
  try {
    await until(() => scroll.scrollableHeight > 64 || undefined)
    tap(trigger)
    await until(() => control(/^Save photo$/))
    const offset = scroll.verticalOffset
    scroll.scrollToVerticalOffset(offset < 32 ? 64 : 0, false)
    await until(() => Math.abs(scroll.verticalOffset - offset) > 1 || undefined)
    await until(() => !control(/^Save photo$/) || undefined)
    check('scrolling the screen dismisses its open action menu', true, scroll.verticalOffset)
  } finally {
    content.removeChild(spacer)
  }
}
setTimeout(() => {
  void run()
    .catch(recordError)
    .finally(() => save(true))
}, 0)
