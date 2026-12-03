import {
  File,
  Frame,
  GestureTypes,
  ScrollView,
  View,
  isIOS,
  knownFolders,
  path,
} from '@nativescript/core'
import { GlassView, GlassContainer } from '@rafaelaugusto/jolt/glass'

const folder = knownFolders.documents()
const request = path.join(folder.path, 'chrome-check-request.json')
const options: { capture?: boolean; solid?: boolean } = File.exists(request)
  ? JSON.parse(File.fromPath(request).readTextSync())
  : {}
const samples: { name: string; value: unknown }[] = []
const errors: string[] = []
function save(done = false) {
  folder.getFile('chrome-check.json').writeTextSync(JSON.stringify({ done, samples, errors }))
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
  const { router } = require('./router') as typeof import('./router')
  await router.replace('/showcase/glass')
  await until(() => tree().find((v) => v.id === 'walks-tabs' && v.isLoaded))
  const glass = () => tree().filter((v): v is GlassView => v instanceof GlassView && v.isLoaded)
  const backend =
    !isIOS || options.solid
      ? 'solid'
      : parseInt(UIDevice.currentDevice.systemVersion, 10) >= 26
        ? 'liquid-glass'
        : 'blur'
  save()
  await wait(options.capture ? 2200 : 300)
  const bars = glass()
  check(
    'closed bars and trigger use the expected platform material',
    backend === 'solid'
      ? !bars.length
      : bars.length === 3 && bars.every((v) => v.glassBackend === backend),
    { backend, views: bars.map((v) => v.glassBackend) },
  )
  const pageHeight = Frame.topmost()!.currentPage!.getActualSize().height
  for (const id of ['walks-bar', 'walks-tabs']) {
    const view = tree().find((view) => view.id === id)!
    const size = view.getActualSize()
    const top = view.getLocationRelativeTo(Frame.topmost()!.currentPage!)?.y ?? -1
    check(
      id + ' fits its content and stays onscreen',
      size.height >= 44 &&
        size.height < pageHeight / 3 &&
        top >= -1 &&
        top + size.height <= pageHeight + 1,
      { size, top, pageHeight },
    )
  }
  const scroll = tree().find((v): v is ScrollView => v instanceof ScrollView)
  scroll?.scrollToVerticalOffset(112, true)
  await wait(800)
  check(
    'content scrolls under the bars',
    !!scroll && scroll.verticalOffset > 20,
    scroll?.verticalOffset,
  )
  const trigger = await until(() => control(/^(Actions|Ações)$/i))
  const buttonPosition = trigger.getLocationOnScreen()
  tap(trigger)
  await until(() => control(/View saved walks|Ver trilhas salvas/))
  await wait(550)
  const panel = await until(() =>
    tree().find((view) => view.id === 'walks-actions' && view instanceof ScrollView),
  )
  const location = panel.getLocationOnScreen()
  const size = panel.getActualSize()
  const bottom = location.y + size.height
  const triggerBottom = buttonPosition.y + trigger.getActualSize().height
  check(
    'dial opens beside the trigger',
    Math.min(
      Math.abs(bottom - buttonPosition.y),
      Math.abs(bottom - triggerBottom),
      Math.abs(location.y - triggerBottom),
    ) <= 18,
    { location, size, buttonPosition, triggerBottom },
  )
  if (backend !== 'solid') {
    const container = tree().find((v) => v instanceof GlassContainer)
    const siblings = glass().filter((v) => v.parent === container)
    check(
      'actions and trigger share one native material container',
      siblings.length === 4,
      siblings.length,
    )
    check(
      'glass ancestors are fully opaque',
      siblings.every((view) => {
        for (let native = view.ios; native; native = native.superview)
          if (native.alpha < 0.999) return false
        return true
      }),
      siblings.map((v) => v.ios.alpha),
    )
  }
  await wait(options.capture ? 1300 : 150)
  tap(await until(() => control(/View saved walks|Ver trilhas salvas/)))
  await wait(800)
  check(
    'choosing an action closes the dial',
    !control(/View saved walks|Ver trilhas salvas/),
    !!control(/View saved walks|Ver trilhas salvas/),
  )
}
setTimeout(() => {
  void run()
    .catch(recordError)
    .finally(() => save(true))
}, 0)
