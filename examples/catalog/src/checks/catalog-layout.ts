import { checkSwipeActions } from './swipe-actions-layout'
import { checkPagination } from './pagination-layout'
import {
  Button,
  Frame,
  GestureTypes,
  Label,
  ScrollView,
  TextField,
  View,
  isAndroid,
  isIOS,
  knownFolders,
} from '@nativescript/core'

function tree(view: View | undefined = Frame.topmost()?.currentPage): View[] {
  if (!view) return []
  const children: View[] = []
  view.eachChildView((child) => {
    children.push(...tree(child))
    return true
  })
  return [view, ...children]
}
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
function bounds(view: View) {
  const point = view.getLocationInWindow()
  const size = view.getActualSize()
  return { x: point.x, y: point.y, width: size.width, height: size.height }
}
function inside(parent: ReturnType<typeof bounds>, child: ReturnType<typeof bounds>) {
  return (
    child.width > 0 &&
    child.x >= parent.x - 1 &&
    child.x + child.width <= parent.x + parent.width + 1
  )
}
function fullTimeWidth(label: Label) {
  return isIOS
    ? label.ios.sizeThatFits(CGSizeMake(10000, 10000)).width
    : label.android.getPaint().measureText(label.text) /
        label.android.getResources().getDisplayMetrics().density
}

function wraps(label: Label) {
  if (isAndroid) return label.android.getLineCount() > 1
  const oneLine = label.ios.sizeThatFits(CGSizeMake(10000, 10000)).height
  return label.getActualSize().height > oneLine + 1
}

async function button(names: string[]) {
  for (let i = 0; i < 60; i++) {
    const view = tree().find(
      (v) =>
        (v instanceof Button || v.getGestureObservers(GestureTypes.tap)?.length) &&
        (names.includes(v.accessibilityLabel ?? '') || names.includes((v as Label).text)),
    )
    if (view && view.getActualSize().width > 0) return view
    await delay(70)
  }
  throw new Error('Missing native action: ' + names.join(' / '))
}
function press(view: View) {
  if (view instanceof Button) {
    if (isAndroid) view.android.performClick()
    else view.ios.sendActionsForControlEvents(1 << 6)
    return
  }
  for (const observer of view.getGestureObservers(GestureTypes.tap) ?? []) {
    observer.callback.call(observer.context, {
      eventName: 'tap',
      object: view,
      getX: () => 0,
      getY: () => 0,
    } as never)
  }
}
async function exercise(demo: 'tour' | 'timeline') {
  if (demo === 'timeline') {
    const action = await button(['Approve and continue', 'Aprovar e continuar'])
    const scroll = tree().find((view) => view instanceof ScrollView) as ScrollView | undefined
    scroll?.scrollToVerticalOffset(scroll.scrollableHeight, true)
    await delay(500)
    press(action)
    await button(['Start again', 'Recomeçar'])
    await delay(650)
    scroll?.scrollToVerticalOffset(0, true)
    await delay(450)
    return 'approved'
  }
  press(await button(['Show me around', 'Me mostre por aqui']))
  const next = await button(['Next', 'Próximo'])
  await delay(850)
  press(next)
  await delay(600)
  press(await button(['End tour', 'Encerrar tour']))
  await delay(450)
  return 'dismissed'
}
async function checkSegmentRows() {
  const result = []
  for (const group of ['Outside', 'Inside']) {
    if (group === 'Inside') press(await button(['Open filters']))
    await delay(500)
    const radios = tree().filter(
      (view) => view.accessibilityHint === group && view.accessibilityRole === 'radioButton',
    )
    const boxes = radios.map(bounds)
    const [a, b, c, d] = boxes
    if (
      !a ||
      !b ||
      !c ||
      !d ||
      radios.length !== 4 ||
      Math.abs(a.y - b.y) > 1 ||
      Math.abs(c.y - d.y) > 1 ||
      c.y < a.y + a.height - 1 ||
      boxes.some((box) => box.width <= 0 || Math.abs(box.width - a.width) > 1)
    )
      throw new Error(group + ' segment frames: ' + JSON.stringify(boxes))
    press(radios[3]!)
    await delay(300)
    const value = tree().find(
      (view) => view.id === 'rows-' + group.toLowerCase() + '-value',
    ) as Label
    if (value?.text !== 'closed' || radios[3]!.accessibilityState !== 'checked')
      throw new Error(group + ' did not select the last option')
    result.push({ group, boxes, selected: value.text })
  }
  return result
}

async function checkRemovals() {
  const cases = [
    ['Remove row', 'removal-table', 'Atlas'],
    ['Remove step', 'removal-timeline', 'Brief'],
    ['Remove tile', 'removal-masonry', 'north'],
    ['Remove track', 'removal-sortable', 'Morning light'],
    ['Remove segment', 'removal-donut', 'Research'],
  ] as const
  press(await button(['Remove card']))
  await delay(300)
  const order = (tree().find((view) => view.id === 'removal-order') as Label)?.text
  if (!order || order.includes('identity:') || !order.includes('editorial:ideas'))
    throw new Error('Unexpected board after removal: ' + order)
  press(await button(['Move from outside']))
  await delay(450)
  const moved = (tree().find((view) => view.id === 'removal-order') as Label)?.text
  if (!moved?.includes('editorial:making'))
    throw new Error('External move did not reach the destination lane')
  for (const [action, id, label] of cases) {
    const root = tree().find((view) => view.id === id)
    if (!root) throw new Error('Missing collection ' + id)
    const contains = () =>
      tree(root).some((v) => (v as Label).text === label || v.accessibilityLabel?.includes(label))
    if (!contains()) throw new Error('Expected ' + label + ' before removal')
    press(await button([action]))
    await delay(500)
    if (contains()) throw new Error(label + ' still present after removal')
  }
  return { order, moved, removed: cases.map((entry) => entry[2]) }
}

export async function checkLayout(
  demo: 'timeline' | 'tour' | 'swipe-actions' | 'pagination' | 'segmented-rows' | 'removals',
) {
  if (demo === 'segmented-rows') return checkSegmentRows()
  if (demo === 'removals') return checkRemovals()
  for (
    let n = 0;
    n < 100 && !tree().some((v) => v.id === 'catalog-demo-boundary' && v.getActualSize().width > 0);
    n++
  )
    await delay(60)
  if (demo === 'swipe-actions') return checkSwipeActions()
  if (demo === 'pagination') return checkPagination()
  const probe = () => {
    const views = tree()
    const id = (name: string) => views.find((v) => v.id === name)!
    const boundary = bounds(id('catalog-demo-boundary'))
    if (demo === 'tour') {
      const card = bounds(id('tour-name-card'))
      const title = id('tour-name-title') as Label
      const heading = bounds(title)
      const editor = bounds(tree(id('tour-name-card')).find((v) => v instanceof TextField)!)
      return {
        boundary,
        card,
        heading,
        editor,
        pass:
          inside(boundary, card) && inside(card, heading) && inside(card, editor) && wraps(title),
      }
    }
    const title = views.find(
      (v) => v instanceof Label && /first design workshop|primeira oficina/.test(v.text),
    )!
    const label = views.find((v) => v instanceof Label && v.text === '09:00–10:45 UTC') as Label
    const card = bounds(id('timeline-card')),
      heading = bounds(title),
      time = bounds(label)
    const intrinsicTime = fullTimeWidth(label)
    return {
      boundary,
      card,
      heading,
      time,
      intrinsicTime,
      pass:
        inside(boundary, card) &&
        inside(card, heading) &&
        inside(card, time) &&
        heading.x + heading.width <= time.x + 1 &&
        Math.abs(heading.y - time.y) <= 1 &&
        wraps(title as Label) &&
        time.width + 1 >= intrinsicTime,
    }
  }
  const report = knownFolders.documents().getFile('catalog-interaction-geometry.json')
  let last: ReturnType<typeof probe> | undefined
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const next = probe()
      if (last && JSON.stringify(next) === JSON.stringify(last)) {
        report.writeTextSync(JSON.stringify(next))
        if (!next.pass) throw new Error('Native catalog content overflows: ' + JSON.stringify(next))
        const action = await exercise(demo)
        return { ...next, action }
      }
      last = next
    } catch (error) {
      if (last) throw error
    }
    await delay(100)
  }
  throw new Error('Catalog views did not reach stable native bounds')
}
