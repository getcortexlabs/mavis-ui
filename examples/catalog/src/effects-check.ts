import {
  Button,
  Color,
  Frame,
  GestureTypes,
  Image,
  Label,
  ScrollView,
  View,
  knownFolders,
} from '@nativescript/core'

const documents = knownFolders.documents()
export const language =
  documents.getFile('effects-language.txt').readTextSync().trim() === 'pt' ? 'pt' : 'en'
const failures: string[] = []
const samples: { name: string; time: number }[] = []
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
function save(done = false) {
  documents
    .getFile('effects-check.json')
    .writeTextSync(JSON.stringify({ done, language, samples, failures }))
}
export function recordError(error: unknown) {
  failures.push(String((error as Error)?.stack ?? error))
  save()
}
function tree(root?: View): View[] {
  if (!root) return []
  const result = [root]
  root.eachChildView((child) => {
    result.push(...tree(child))
    return true
  })
  return result
}
const all = () => tree(Frame.topmost()?.currentPage)
const find = (id: string) => all().find((view) => view.id === id)
const content = (id: string) => (find(id) as Label | undefined)?.text ?? ''
async function waitFor(test: () => boolean, name: string) {
  for (let n = 0; n < 100; n++) {
    if (test()) return
    await delay(100)
  }
  const target = find(name)
  const details = target
    ? {
        type: target.typeName,
        size: target.getActualSize(),
        text: (target as Label).text,
        nativeText: target.ios?.text,
        frame: target.ios?.bounds?.size,
      }
    : all()
        .filter((v) => v.id)
        .map((v) => v.id)
  throw new Error(
    'Timed out waiting for ' + name + ': ' + JSON.stringify(details) + ' ' + content('prism-error'),
  )
}
async function show(id: string) {
  await waitFor(() => !!find(id)?.getActualSize().height, id)
  const view = find(id)!
  const scroll = all().find((v): v is ScrollView => v instanceof ScrollView)!
  scroll.scrollToVerticalOffset(
    scroll.verticalOffset + view.getLocationOnScreen().y - scroll.getLocationOnScreen().y - 26,
    false,
  )
  await delay(460)
  samples.push({ name: id, time: Date.now() })
  save()
}
function press(id: string) {
  const view = find(id)
  if (!view || !view.isEnabled) throw new Error('Missing enabled control ' + id)
  const gestures = view.getGestureObservers(GestureTypes.tap) ?? []
  if (!(view instanceof Button) && gestures.length) {
    for (const gesture of gestures)
      gesture.callback.call(gesture.context, { eventName: 'tap', object: view } as never)
  } else view.notify({ eventName: 'tap', object: view })
}
async function run() {
  const { router } = await import('./router')
  save()
  await show('lustre-paint')
  for (const action of ['radial', 'shift', 'conic', 'shift', 'linear']) {
    press('lustre-' + action)
    await delay(640)
  }
  await router.replace('/showcase/glyph')
  await show('glyph-headline')
  press('glyph-replay')
  await delay(1500)
  press('glyph-line')
  await delay(1350)
  await show('glyph-lumens')
  if (!find('glyph-headline')?.getActualSize().height)
    throw new Error('Glyph headline lost its intrinsic height after text replacement')
  press('glyph-brighter')
  await delay(860)
  press('glyph-dimmer')
  await delay(860)
  await show('glyph-bell')
  press('glyph-subscribe')
  await delay(620)
  press('glyph-ring')
  await delay(960)
  press('glyph-like')
  await delay(680)
  await router.replace('/showcase/prism')
  await show('prism-sky')
  press('prism-wish')
  press('prism-confetti')
  await waitFor(() => /1/.test(content('prism-celebrated')), 'semantic celebration')
  await delay(1600)
  await show('prism-blur')
  press('prism-soften')
  await delay(1050)
  press('prism-soften')
  await delay(880)
  await show('prism-glass-scene')
  await waitFor(
    () => content('prism-glass-backend') === 'solid · unsupported',
    'solid native glass fallback',
  )
  const backdrop = find('prism-glass')?.backgroundColor
  if (!(backdrop instanceof Color) || backdrop.hex.toLowerCase() !== '#221c3d')
    throw new Error('Missing opaque native glass background')
  press('prism-frost')
  await delay(750)
  await show('prism-shape')
  press('prism-morph')
  await delay(1120)
  await show('prism-photo')
  const image = () => tree(find('prism-photo')).find((v): v is Image => v instanceof Image)
  const original = image()?.imageSource
  if (!original) throw new Error('Missing loaded MImage')
  press('prism-prepare')
  await waitFor(() => content('prism-status') === 'paused', 'paused dissolve')
  press('prism-seek')
  await delay(800)
  if (image()?.imageSource !== original) throw new Error('Seeking changed the model')
  press('prism-finish')
  await waitFor(
    () => content('prism-status') === 'completed' && image()?.imageSource !== original,
    'committed destination',
  )
  await delay(1050)
  samples.push({ name: 'finished', time: Date.now() })
  await router.replace('/checks/glyph-lifetime')
  await show('lt-drawing')
  const readDrawing = async (expected: string) => {
    press('lt-read-drawing')
    await waitFor(
      () => content('lt-drawing-state') === expected,
      expected + ' (actual ' + content('lt-drawing-state') + ')',
    )
    samples.push({ name: expected, time: Date.now() })
  }
  await readDrawing('playing · attached · 1')
  press('lt-pause-drawing')
  press('lt-toggle')
  await waitFor(() => !find('lt-drawing'), 'drawing removed from page')
  await readDrawing('paused · detached · 1')
  press('lt-edit-drawing')
  press('lt-toggle')
  await show('lt-drawing')
  await readDrawing('paused · detached · 1')
  press('lt-play-drawing')
  await readDrawing('playing · attached · 1')
  press('lt-toggle')
  await waitFor(() => !find('lt-drawing'), 'drawing cached again')
  press('lt-unmount')
  await waitFor(() => content('lt-drawing-releases') === '1', 'one release during cache eviction')
}
void run()
  .catch(recordError)
  .finally(() => save(true))
