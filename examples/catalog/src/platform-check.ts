import {
  Frame,
  View,
  Label,
  Button,
  ScrollView,
  Image,
  GestureTypes,
  isIOS,
  knownFolders,
} from '@nativescript/core'
import { configure } from '@rafaelaugusto/jolt'

const samples: { name: string; value: unknown }[] = [],
  failures: string[] = []
export const language =
  knownFolders.documents().getFile('platform-language.txt').readTextSync().trim() === 'pt'
    ? 'pt'
    : 'en'
const chapters: Record<string, number> = {}
const startedAt = new Date().toISOString()
function save(done = false) {
  knownFolders
    .documents()
    .getFile('platform-check.json')
    .writeTextSync(
      JSON.stringify({ startedAt, language, chapters, done, samples, failures }, null, 2),
    )
}
export function recordError(error: unknown) {
  failures.push(String((error as Error)?.stack ?? error))
  save()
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
const text = (id: string) => (find(id) as Label | undefined)?.text ?? ''
function record(name: string, value: unknown, valid: boolean) {
  samples.push({ name, value })
  if (!valid) failures.push(name)
  save()
}
async function until(predicate: () => boolean, name: string) {
  for (let n = 0; n < 120; n++) {
    if (predicate()) return
    await delay(100)
  }
  const details = [
    text('orbit-ready'),
    text('orbit-error'),
    text('prism-ready'),
    text('prism-error'),
  ].filter(Boolean)
  throw new Error(`Timed out: ${name}. ${details.join(' · ')}`)
}
function tap(id: string) {
  const view = find(id)!
  if (!view) throw new Error(`Missing ${id}`)
  const taps = view.getGestureObservers(GestureTypes.tap) ?? []
  if (!(view instanceof Button) && taps.length)
    for (const tap of taps)
      tap.callback.call(tap.context, { eventName: 'tap', object: view } as never)
  else view.notify({ eventName: 'tap', object: view })
}
const image = () => views(find('prism-photo')).find((view) => view instanceof Image) as Image
const position = (id: string) => {
  const native = find(id)!.nativeViewProtected
  const layer = isIOS ? (native.layer.presentationLayer() ?? native.layer) : undefined
  return isIOS
    ? { x: layer.transform.m41, y: layer.transform.m42 }
    : { x: native.getTranslationX(), y: native.getTranslationY() }
}
async function reveal(id: string, inset = 80) {
  const view = find(id)!
  const scroll = views().find((v): v is ScrollView => v instanceof ScrollView)
  if (!scroll) throw new Error('Missing showcase scroll view')
  const offset = view.getLocationOnScreen().y - scroll.getLocationOnScreen().y
  scroll.scrollToVerticalOffset(scroll.verticalOffset + offset - inset, false)
  await delay(450)
}
function chapter(name: string) {
  chapters[name] = Date.now()
  save()
}
async function run() {
  save()
  const { router } = require('./router') as typeof import('./router')
  await until(() => !!find('inspect-start')?.isLoaded, 'inspection controls')
  await delay(500)
  chapter('inspect')
  tap('inspect-start')
  await delay(650)
  tap('inspect-seek')
  await until(() => !!text('inspect-sample'), 'native inspector reads its selected target')
  record(
    'declared diagnostic collector remains available',
    text('inspect-collector'),
    text('inspect-collector') === 'catalog-inspection',
  )
  await delay(750)
  tap('inspect-tune')
  await until(() => text('inspect-code').includes('800'), 'application-owned spring settings')
  await delay(700)
  tap('inspect-stop')
  tap('inspect-replay')
  await until(() => !!text('inspect-outcome'), 'semantic drag completes')
  record(
    'three semantic checkpoints and zero resources',
    text('inspect-outcome'),
    text('inspect-outcome') === '3/3 · 0 resources',
  )
  await delay(900)
  tap('inspect-measure')
  await until(() => text('inspect-cost').includes('64 reads'), 'explicit inspection cost')
  record('64 explicit inspection reads', text('inspect-cost'), true)
  tap('inspect-disconnect')
  await until(() => text('inspect-collector').includes('active'), 'borrowed diagnostics preserved')
  chapter('inspectEnd')
  await router.replace('/showcase/orbit')
  await until(() => /Ready to move|Pronto para mover/.test(text('orbit-ready')), 'physics layout')
  await reveal('orbit-arena')
  chapter('orbit')
  await delay(650)
  tap('orbit-pause')
  await delay(100)
  const held = position('orbit-ball-2')
  await delay(200)
  record(
    'physics pauses native presentation',
    position('orbit-ball-2'),
    JSON.stringify(position('orbit-ball-2')) === JSON.stringify(held),
  )
  tap('orbit-reset')
  tap('orbit-pause')
  tap('orbit-impulse')
  await delay(250)
  record(
    'physics impulse moves native presentation',
    position('orbit-ball-2'),
    JSON.stringify(position('orbit-ball-2')) !== JSON.stringify(held),
  )
  await delay(900)
  tap('orbit-mount')
  await delay(500)
  tap('orbit-mount')
  await until(
    () => /Ready to move|Pronto para mover/.test(text('orbit-ready')),
    'new physics world',
  )
  record('physics remount has no error', text('orbit-error'), !find('orbit-error'))
  await delay(700)
  chapter('orbitEnd')
  await router.replace('/showcase/field')
  await until(() => !!find('field-ball')?.isLoaded, 'gravity presentation')
  await reveal('field-ball', 140)
  chapter('field')
  await delay(650)
  tap('field-drop')
  await delay(120)
  tap('field-pause')
  await delay(100)
  const gravityHeld = position('field-ball')
  await delay(150)
  record(
    'gravity pauses native presentation',
    position('field-ball'),
    Math.abs(position('field-ball').y - gravityHeld.y) < 1,
  )
  tap('field-toss')
  await until(() => /^(Landed|Pousou)$/.test(text('field-status')), 'gravity landing')
  record('gravity reaches a native landing', position('field-ball'), position('field-ball').y > 150)
  await delay(700)
  await reveal('field-feel-medium', 190)
  tap('field-feel-medium')
  await until(() => !!find('field-felt'), 'native haptic outcome')
  record(
    'native haptic reports an impact request without claiming output',
    text('field-felt'),
    /^(Native impact|Impacto nativo) · /.test(text('field-felt')),
  )
  await delay(1100)
  await reveal('field-enable', 300)
  tap('field-enable')
  await until(
    () => /No prompt needed|Sem pedido necessário/.test(text('field-permission')),
    'native sensor permission result',
  )
  record(
    'native sensor permission does not imply hardware availability',
    text('field-kind-rotation'),
    !/^(Error|Erro|Released|Liberado)$/.test(text('field-kind-rotation')),
  )
  await reveal('field-compass', 190)
  tap('field-replay')
  await until(
    () => /sample, not this device|amostra, não este aparelho/.test(text('field-source')),
    'native synthetic tilt',
  )
  record('native replay is labelled as synthetic', text('field-source'), true)
  await delay(1450)
  await reveal('field-source', 260)
  await delay(800)
  chapter('fieldEnd')
  tap('field-remount')
  await delay(250)
  record(
    'gravity replacement resets its native presentation',
    position('field-ball'),
    Math.abs(position('field-ball').y) < 1,
  )
  await router.replace('/checks/field')
  await until(() => !!find('sensor-ownership')?.isLoaded, 'sensor fixture mounted')
  tap('sensor-ownership')
  await until(() => !!text('sensor-ownership-result'), 'sensor replay fixture')
  const replayResult = text('sensor-ownership-result')
  record('shared replay lifecycle', replayResult, replayResult.endsWith('sibling completes'))
  await router.replace('/showcase/prism')
  await until(() => !!find('prism-photo')?.isLoaded, 'Prism image mounted')
  await reveal('prism-photo')
  await until(() => /ready|pronta/i.test(text('prism-ready')), 'decoded image')
  await delay(600)
  tap('prism-confetti')
  tap('prism-soften')
  tap('prism-morph')
  await delay(900)
  record(
    'native surface effects remain mounted',
    !!find('prism-shape')?.nativeViewProtected,
    !failures.length,
  )
  const original = image().imageSource
  tap('prism-prepare')
  await until(() => text('prism-status') === 'paused', 'prepared dissolve')
  tap('prism-seek')
  record(
    'paused dissolve retains the source',
    image().imageSource === original,
    image().imageSource === original,
  )
  tap('prism-finish')
  await until(() => text('prism-status') === 'completed', 'completed dissolve')
  record(
    'dissolve commits a prepared image',
    image().imageSource !== original,
    image().imageSource !== original,
  )
  const previousView = image()
  tap('prism-replace')
  await until(
    () => image() !== previousView && /ready|pronta/i.test(text('prism-ready')),
    'replacement image',
  )
  tap('prism-prepare')
  await until(() => text('prism-status') === 'paused', 'second dissolve')
  tap('prism-stop')
  await until(() => text('prism-status') === 'cancelled', 'cancelled dissolve')
  record('cancel leaves the loaded model coherent', !!image().imageSource, !!image().imageSource)
  if (isIOS) {
    record(
      'system symbol capability',
      find('prism-bounce')?.isEnabled,
      !!find('prism-bounce')?.isEnabled,
    )
    tap('prism-bounce')
    tap('prism-liquid')
    await delay(300)
    tap('prism-liquid')
  } else
    record(
      'unsupported liquid is disabled',
      find('prism-liquid')?.isEnabled,
      find('prism-liquid')?.isEnabled === false,
    )
  tap('prism-mount')
  await delay(100)
  record('surface teardown removes native children', !!find('prism-photo'), !find('prism-photo'))
  tap('prism-mount')
  await until(() => /ready|pronta/i.test(text('prism-ready')), 'remounted image')
  configure({ reducedMotion: 'always' })
  await router.replace('/showcase/prism')
  await until(() => !!find('prism-photo')?.isLoaded, 'reduced image mounted')
  await reveal('prism-photo')
  await until(() => /ready|pronta/i.test(text('prism-ready')), 'reduced image')
  tap('prism-dissolve')
  await until(() => text('prism-status') === 'completed', 'reduced dissolve')
  record('reduced motion commits destination', text('prism-status'), true)
  configure({ reducedMotion: 'never' })
  await router.replace('/checks/scroll-sources')
  await until(() => text('sources-mode') === 'native', 'fixed-row list source')
  chapter('scrollSources')
  await delay(600)
  tap('sources-jump')
  await until(() => position('sources-marker').x > 70, 'fixed-row list drives the marker')
  record('fixed rows drive native presentation', position('sources-marker').x, true)
  await delay(800)
  tap('sources-reset')
  await until(() => Math.abs(position('sources-marker').x) < 1, 'fixed row source resets')
  await delay(500)
  tap('sources-toggle')
  await until(() => text('sources-mode') === 'native · scheduler', 'horizontal bindings')
  const horizontal = views().find(
    (view): view is ScrollView => view instanceof ScrollView && view.orientation === 'horizontal',
  )
  if (!horizontal) throw new Error('Missing horizontal scroll view.')
  horizontal.scrollToHorizontalOffset(120, false)
  await until(() => {
    const x = position('sources-marker').x
    return x > 20 && Math.abs(x - position('sources-peer').x) < 2
  }, 'horizontal native and scheduler offsets agree')
  record(
    'horizontal native and scheduler agree',
    {
      offset: horizontal.horizontalOffset,
      native: position('sources-marker').x,
      scheduler: position('sources-peer').x,
    },
    true,
  )
  await delay(750)
  horizontal.scrollToHorizontalOffset(0, false)
  await delay(400)
  // Change the actual native scroller direction, leaving the shared screen code unchanged.
  const platformView = horizontal.nativeViewProtected
  const priorDirection = isIOS
    ? platformView.semanticContentAttribute
    : platformView.getLayoutDirection()
  try {
    if (isIOS) platformView.semanticContentAttribute = UISemanticContentAttribute.ForceRightToLeft
    else platformView.setLayoutDirection(android.view.View.LAYOUT_DIRECTION_RTL)
    horizontal.scrollToHorizontalOffset(160, false)
    await until(
      () =>
        position('sources-marker').x > 20 &&
        Math.abs(position('sources-marker').x - position('sources-peer').x) < 2,
      'RTL native and scheduler offsets agree',
    )
    record(
      'RTL horizontal mapped presentation',
      {
        offset: horizontal.horizontalOffset,
        native: position('sources-marker').x,
        scheduler: position('sources-peer').x,
      },
      true,
    )
    if (isIOS)
      platformView.setContentOffsetAnimated({ x: -24, y: platformView.contentOffset.y }, false)
    else horizontal.scrollToHorizontalOffset(-24, false)
    await until(
      () => Math.abs(position('sources-marker').x) < 1 && Math.abs(position('sources-peer').x) < 1,
      'clamped leading overscroll',
    )
    record(
      'bounds clamp leading overscroll on both paths',
      {
        offset: horizontal.horizontalOffset,
        native: position('sources-marker').x,
        scheduler: position('sources-peer').x,
      },
      true,
    )
  } finally {
    if (isIOS) platformView.semanticContentAttribute = priorDirection
    else platformView.setLayoutDirection(priorDirection)
  }
  chapter('scrollSourcesEnd')
  await router.replace('/showcase')
  await delay(100)
  record(
    'navigation releases all new presentations',
    views().filter((view) => /^(prism|orbit|field)-/.test(view.id ?? '')).length,
    !views().some((view) => /^(prism|orbit|field)-/.test(view.id ?? '')),
  )
}
void run()
  .catch(recordError)
  .finally(() => {
    configure({ reducedMotion: 'user' })
    save(true)
  })
