import { Button, Frame, GestureTypes, Label, Screen, View, knownFolders } from '@nativescript/core'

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

async function until(check: () => boolean, description: string | (() => string)) {
  for (let n = 0; n < 120; n++) {
    if (check()) return
    await delay(50)
  }
  throw new Error(
    `Timed out waiting for ${typeof description === 'string' ? description : description()}`,
  )
}

function tap(view: View) {
  const callbacks = view instanceof Button ? [] : (view.getGestureObservers(GestureTypes.tap) ?? [])
  if (callbacks.length) {
    for (const callback of callbacks)
      callback.callback.call(callback.context, {
        eventName: 'tap',
        object: view,
        getX: () => view.getActualSize().width / 2,
        getY: () => view.getActualSize().height / 2,
      } as never)
  } else view.notify({ eventName: 'tap', object: view })
}

export async function checkSwipeActions(): Promise<unknown> {
  const named = (label: string) => views().find((view) => view.accessibilityLabel === label)
  const cardContent = () => views().find((view) => view.id === 'swipe-message')
  await until(() => !!cardContent() && !!(named('Star') || named('Favoritar')), 'the inbox row')
  const portuguese = !!named('Favoritar')
  let candidate: View | undefined = cardContent()
  while (candidate && !candidate.getGestureObservers(GestureTypes.pan)?.length)
    candidate = candidate.parent as View | undefined
  if (!candidate) throw new Error('The message has no native swipe surface')
  const surface = candidate
  await until(() => surface.getActualSize().width > 192, 'measured message bounds')
  const origin = surface.getLocationInWindow().x
  const right = origin + surface.getActualSize().width
  const samples: { label: string; width: number; reveal: number; left: number; right: number }[] =
    []

  function ancestors(view: View) {
    const result = []
    for (
      let v: View | undefined = view;
      v && v !== surface.parent;
      v = v.parent as View | undefined
    )
      result.push({
        name: v.typeName,
        left: v.getLocationInWindow().x,
        width: v.getActualSize().width,
      })
    return result
  }

  async function expose(label: string, direction: 1 | -1) {
    const observers = surface.getGestureObservers(GestureTypes.pan) ?? []
    for (const [state, deltaX] of [
      [1, 0],
      [2, 100 * direction],
      [3, 100 * direction],
    ]) {
      for (const observer of observers)
        observer.callback.call(observer.context, {
          object: surface,
          eventName: 'pan',
          state,
          deltaX,
          deltaY: 0,
        } as never)
      await delay(60)
    }
    const action = named(label)
    if (!action) throw new Error(`Missing swipe action “${label}”`)
    const bounds = () => {
      const left = action.getLocationInWindow().x
      const width = action.getActualSize().width
      return {
        label,
        width,
        reveal: surface.getLocationInWindow().x - origin,
        left,
        right: left + width,
      }
    }
    await until(
      () => {
        const box = bounds()
        const start = direction === 1 ? origin : right + box.reveal
        const end = direction === 1 ? origin + box.reveal : right
        return (
          Math.abs(box.reveal - direction * 96) <= 1 &&
          Math.abs(box.width - 96) <= 1 &&
          Math.abs(box.left - start) <= 1 &&
          Math.abs(box.right - end) <= 1
        )
      },
      () =>
        `96 DIP action “${label}” aligned with its reveal: ${JSON.stringify({ origin, surfaceRight: right, ...bounds(), ancestors: ancestors(action) })}`,
    )
    samples.push(bounds())
    tap(action)
  }

  const star = portuguese ? 'Favoritar' : 'Star'
  const unstar = portuguese ? 'Desmarcar' : 'Unstar'
  for (const [label, next] of [
    [star, unstar],
    [unstar, star],
  ]) {
    await expose(label, 1)
    await until(
      () => !!named(next) && Math.abs(surface.getLocationInWindow().x - origin) <= 1,
      `activation of “${label}” and row closure`,
    )
  }
  await expose(portuguese ? 'Arquivar' : 'Archive', -1)
  await until(() => !cardContent(), 'archive to remove the message')
  const undo = named(portuguese ? 'Desfazer' : 'Undo archive')
  if (!undo) throw new Error('Missing undo action after archiving')
  tap(undo)
  await until(() => !!cardContent(), 'undo to restore the message')
  return {
    language: portuguese ? 'pt' : 'en',
    units: 'DIP',
    nativeInput: 'NativeScript gesture callbacks',
    samples,
  }
}

/** Read the Android demo while adb sends system input. The animated empty state keeps
 * UiAutomator from reporting idle, so the driver uses these native bounds for its taps. */
export async function observeSwipeActionsForSystemInput(lang: 'en' | 'pt') {
  const folder = knownFolders.documents()
  const targets = folder.getFile('catalog-interaction-swipe-targets.json')
  const finished = folder.getFile('catalog-interaction-swipe-finished.txt')
  const labels =
    lang === 'pt'
      ? ['Favoritar', 'Desmarcar', 'Arquivar', 'Desfazer']
      : ['Star', 'Unstar', 'Archive', 'Undo archive']
  const scale = Screen.mainScreen.scale
  const rect = (view: View | undefined) => {
    if (!view) return null
    const location = view.getLocationOnScreen()
    const size = view.getActualSize()
    if (!location || size.width <= 0 || size.height <= 0) return null
    return {
      x: location.x * scale,
      y: location.y * scale,
      width: size.width * scale,
      height: size.height * scale,
    }
  }
  let previous = ''
  for (let attempt = 0; attempt < 1000; attempt++) {
    const nodes = views()
    const content = nodes.find((v) => v.id === 'swipe-message')
    const surface = content?.parent as View | undefined
    const message = rect(surface),
      frame = rect(surface?.parent as View | undefined)
    const result = nodes.find((v) => v.id === 'swipe-result') as Label | undefined
    const actions = Object.fromEntries(
      labels.map((label) => [label, rect(nodes.find((v) => v.accessibilityLabel === label))]),
    )
    const sample = JSON.stringify({
      scale,
      message,
      offset: message && frame ? message.x - frame.x : null,
      result: result?.text,
      actions,
    })
    if (sample !== previous) {
      targets.writeTextSync(sample)
      previous = sample
    }
    if (finished.readTextSync() === 'done') return { input: 'adb system swipe and tap' }
    await delay(80)
  }
  throw new Error('Timed out observing the Android system swipe driver')
}
