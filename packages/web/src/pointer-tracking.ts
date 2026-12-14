import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { pointerFollow } from '@rafaelaugusto/jolt/web/gestures'
import { bind } from '@rafaelaugusto/jolt/web/values'

/** One follower per active hover. Map local, normalized coordinates to the unscaled host. */
export function trackLight(
  runtime: WebRuntime,
  host: HTMLElement,
  light: HTMLElement,
  rest: { x: number; y: number },
) {
  const pointer = pointerFollow(runtime, host, { rest, spring: { duration: 380, bounce: 0 } })
  let release: (() => void) | undefined
  let width = 0
  let height = 0
  function measure() {
    if (pointer.disposed) return
    const w = host.offsetWidth
    const h = host.offsetHeight
    if (!w || !h || (w === width && h === height)) return
    release?.()
    width = w
    height = h
    const x = pointer.x.to([-1, 1], [0, width])
    const y = pointer.y.to([-1, 1], [0, height])
    let binding: ReturnType<typeof bind> | undefined
    release = () => {
      binding?.dispose()
      x.dispose()
      y.dispose()
    }
    binding = bind(runtime, light, { x, y })
  }
  const observer = new host.ownerDocument.defaultView!.ResizeObserver(() => {
    try {
      measure()
    } catch {
      dispose()
    }
  })
  function dispose() {
    observer.disconnect()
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
    return dispose
  } catch (error) {
    dispose()
    throw error
  }
}
