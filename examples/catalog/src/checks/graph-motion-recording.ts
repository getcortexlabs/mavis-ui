import { Button, Frame, GestureTypes, Label, ScrollView, View, isIOS } from '@nativescript/core'
export type GraphMotionDemo =
  'combined-values' | 'seekable-scene' | 'section-scroll' | 'list-exits' | 'horizontal-sortable'
const delay = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))
function lookup(
  matches: (view: View) => boolean,
  root: View | undefined = Frame.topmost()?.currentPage,
): View | undefined {
  if (!root) return
  if (matches(root)) return root
  let found: View | undefined
  root.eachChildView((child) => {
    found ??= lookup(matches, child)
    return !found
  })
  return found
}
function item(id: string) {
  const v = lookup((v) => v.id === id)
  if (!v) throw new Error('Missing catalog control ' + id)
  return v
}
function activate(view: View) {
  const taps = view instanceof Button ? [] : (view.getGestureObservers(GestureTypes.tap) ?? [])
  if (!taps.length) view.notify({ eventName: 'tap', object: view })
  else
    for (const tap of taps)
      tap.callback.call(tap.context, {
        eventName: 'tap',
        object: view,
        getX: () => view.getActualSize().width / 2,
        getY: () => view.getActualSize().height / 2,
      } as never)
}
const text = (id: string) => (item(id) as Label).text
function scroller(id: string) {
  for (let v: View | undefined = item(id); v; v = v.parent as View | undefined)
    if (v instanceof ScrollView) return v
  throw new Error('Missing scroll source for ' + id)
}
/** Place the real leaving rows on screen before starting the native recorder. */
export async function frameGraphDemo(demo: GraphMotionDemo) {
  const firstId = {
    'combined-values': 'combined-retarget',
    'seekable-scene': 'scene-play',
    'section-scroll': 'scroll-check-auto',
    'list-exits': 'exit-list',
    'horizontal-sortable': 'sort-orientation',
  }[demo]
  const deadline = Date.now() + 8000
  while (
    !lookup((view) => view.id === firstId && view.isLoaded && view.getActualSize().height > 0)
  ) {
    if (Date.now() >= deadline) throw new Error('Catalog control did not finish layout: ' + firstId)
    await delay(60)
  }
  if (demo === 'list-exits') {
    const scroll = scroller('exit-list')
    scroll.scrollToVerticalOffset(
      item('exit-list').getLocationRelativeTo(scroll)!.y + scroll.verticalOffset - 28,
      false,
    )
  }
}
export async function recordGraphDemo(demo: GraphMotionDemo) {
  const press = async (id: string, hold = 600) => {
    activate(item(id))
    await delay(hold)
  }
  if (demo === 'combined-values') {
    await press('combined-retarget', 80)
    await press('combined-pause', 650)
    const held = JSON.parse(text('combined-state'))
    if (!held.paused || held.directSpeed !== 0 || held.doubledSpeed !== 0)
      throw new Error('The graph was not paused')
    await press('combined-resume', 850)
    await press('combined-read')
    const resumed = JSON.parse(text('combined-state'))
    if (Math.abs(resumed.position - 40) > 0.05) throw new Error('The graph missed its destination')
    return { held, resumed }
  }
  if (demo === 'seekable-scene') {
    await press('scene-play', 650)
    await press('scene-pause')
    await press('scene-end')
    await press('scene-start')
    await press('scene-mid')
    await press('scene-takeover')
    await press('scene-end')
    const result = JSON.parse(text('scene-state'))
    if (result.value !== 0.2 || result.progress !== 1)
      throw new Error('Scene did not retain the newer owner')
    return result
  }
  if (demo === 'section-scroll') {
    const scroll = scroller('scroll-check-auto')
    const top =
      item('scroll-check-section').getLocationRelativeTo(scroll)!.y + scroll.verticalOffset
    scroll.scrollToVerticalOffset(top + 120, true)
    await delay(950)
    scroll.scrollToVerticalOffset(top - 120, true)
    await delay(850)
    await press('scroll-check-grow')
    await press('scroll-check-refresh')
    if (text('scroll-check-modes') !== 'native,scheduler')
      throw new Error('Expected native and forced scheduler links')
    return { offset: scroll.verticalOffset, execution: text('scroll-check-modes') }
  }
  if (demo === 'list-exits') {
    await press('exit-remove', 220)
    await press('exit-restore', 1050)
    await press('exit-mix', 180)
    const deadline = Date.now() + 7000
    while (text('exit-status') === 'moving' && Date.now() < deadline) await delay(75)
    if (text('exit-status') !== 'complete')
      throw new Error('Layout exit status: ' + text('exit-status'))
    await delay(650)
    const section = item('flow-section')
    const marker = item('flow-marker')
    const scroll = scroller('flow-section')
    scroll.scrollToVerticalOffset(
      section.getLocationRelativeTo(scroll)!.y + scroll.verticalOffset - 40,
      true,
    )
    await delay(700)
    const top = () => {
      if (!isIOS) return marker.getLocationRelativeTo(section)!.y
      const layer = marker.ios.layer.presentationLayer() ?? marker.ios.layer
      const parent = section.ios.layer.presentationLayer() ?? section.ios.layer
      return Number(layer.convertPointToLayer(CGPointMake(0, 0), parent).y)
    }
    const toggle = async () => {
      const samples: number[] = []
      activate(item('flow-toggle'))
      for (let frame = 0; frame < 45; frame++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        samples.push(top())
      }
      return samples
    }
    const closed = top()
    const opening = await toggle()
    const open = top()
    await delay(480)
    const closing = await toggle()
    const intermediate = (samples: number[]) =>
      samples.filter((value) => value > closed + 1 && value < open - 1).length
    const result = {
      status: text('exit-status'),
      closed,
      open,
      returned: top(),
      opening: intermediate(opening),
      closing: intermediate(closing),
    }
    if (
      open < closed + 12 ||
      Math.abs(result.returned - closed) > 1 ||
      (!result.opening && !result.closing)
    )
      throw new Error(
        'Missing intrinsic reflow: ' + JSON.stringify({ ...result, opening, closing }),
      )
    return result
  }
  await press('sort-orientation')
  await press('sort-direction')
  const move = lookup((view) =>
    ['Move later: Morning light', 'Mover para depois: Morning light'].includes(
      view.accessibilityLabel ?? '',
    ),
  )
  if (!move) throw new Error('Missing logical move button')
  activate(move)
  await delay(750)
  if (text('sort-order') !== 'coast,morning,blue,home') throw new Error('Missing logical reorder')
  return { order: text('sort-order') }
}
