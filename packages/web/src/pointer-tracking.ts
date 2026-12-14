import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { pointerFollow } from '@rafaelaugusto/jolt/web/gestures'
import { bind } from '@rafaelaugusto/jolt/web/values'

/** A pressed control or an ancestor may tilt. Read the pointer in the stable
 * document space and map the hovered control's bounds onto its private light. */
export function trackLight(
  runtime: WebRuntime,
  host: HTMLElement,
  light: HTMLElement,
  point: { x: number; y: number },
) {
  const document = host.ownerDocument
  const view = document.defaultView!
  const root = document.documentElement
  const center = () => {
    const rect = root.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  const origin = center()
  const pointer = pointerFollow(runtime, root, {
    coordinates: 'pixels',
    rest: { x: point.x - origin.x, y: point.y - origin.y },
    spring: { duration: 380, bounce: 0 },
  })
  let release: (() => void) | undefined
  let bounds: number[] = []
  function measure() {
    if (pointer.disposed || !light.isConnected) return dispose()
    const box = host.getBoundingClientRect()
    if (!box.width || !box.height) return
    const origin = center()
    const left = box.left - origin.x
    const top = box.top - origin.y
    const next = [left, top, box.width, box.height, host.offsetWidth, host.offsetHeight]
    if (next.every((n, i) => n === bounds[i])) return
    release?.()
    bounds = next
    const x = pointer.x.to([left, left + box.width], [0, host.offsetWidth])
    const y = pointer.y.to([top, top + box.height], [0, host.offsetHeight])
    let binding: ReturnType<typeof bind> | undefined
    release = () => {
      binding?.dispose()
      x.dispose()
      y.dispose()
    }
    binding = bind(runtime, light, { x, y })
  }
  function refresh() {
    try {
      measure()
    } catch {
      dispose()
    }
  }
  const observer = new view.ResizeObserver(refresh)
  function dispose() {
    observer.disconnect()
    document.removeEventListener('scroll', refresh, true)
    try {
      release?.()
    } finally {
      release = undefined
      pointer.dispose()
    }
  }
  try {
    measure()
    observer.observe(host, { box: 'border-box' })
    observer.observe(root, { box: 'border-box' })
    document.addEventListener('scroll', refresh, { capture: true, passive: true })
    return dispose
  } catch (error) {
    dispose()
    throw error
  }
}
