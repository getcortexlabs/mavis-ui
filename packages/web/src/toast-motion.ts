import { onScopeDispose } from 'vue'
import { toastMotion, toastSwipe } from '@getcortexlabs/mavis-core'
import { useMavisTheme, useTouchPrediction } from '@getcortexlabs/mavis-core/vue'
import type { Keyframes, WebRuntime } from '@rafaelaugusto/jolt/web'
import { useMotionContext } from './motion-context.js'
import { drag } from '@rafaelaugusto/jolt/web/gestures'

/** Vue transition hooks for one notification: spring in, leave, and follow a sideways swipe out. */
export function useToastTransition(options: {
  swipeable: () => boolean
  onSwipe: (element: Element) => void
  onDrag: (dragging: boolean) => void
}) {
  const { theme } = useMavisTheme()
  const predict = useTouchPrediction()
  const context = useMotionContext()
  const entries = new Map<
    Element,
    {
      lease: ReturnType<typeof context.acquire>
      playback?: ReturnType<WebRuntime['animate']>
      geometry?: ReturnType<WebRuntime['observeGeometry']>
      drag?: ReturnType<typeof drag>
      generation: number
      swipe: number
      leaving?: () => void
    }
  >()
  function settle(element: Element) {
    const entry = entries.get(element)
    if (!entry?.drag) return
    const dragging = entry.drag.dragging
    entry.drag.animation?.stop()
    entry.drag.dispose()
    entry.drag = undefined
    element.removeAttribute('data-dragging')
    if (dragging) options.onDrag(false)
  }
  function release(element: Element) {
    const entry = entries.get(element)
    if (!entry) return
    settle(element)
    entries.delete(element)
    entry.generation++
    entry.playback?.stop()
    entry.lease.runtime.release(element as HTMLElement)
    entry.geometry?.dispose()
    entry.lease.release()
  }
  function follow(element: Element) {
    const entry = entries.get(element)
    if (!entry || entry.drag || !options.swipeable() || !element.isConnected) return
    entry.drag = drag(entry.lease.runtime, element as HTMLElement, {
      axis: 'x',
      predict,
      onStart: () => {
        element.setAttribute('data-dragging', '')
        element.ownerDocument.getSelection()?.removeAllRanges()
        options.onDrag(true)
      },
      onRelease: (event) => {
        element.removeAttribute('data-dragging')
        options.onDrag(false)
        const direction = toastSwipe(event.x, event.velocity.x)
        if (!direction || entries.get(element) !== entry) return
        entry.swipe = direction
        event.animation.stop()
        options.onSwipe(element)
      },
    })
  }
  function enter(element: Element, done: () => void) {
    const target = element as HTMLElement
    const motion = toastMotion(theme.value)
    let entry = entries.get(element)
    if (!entry) {
      entry = { lease: context.acquire(element.ownerDocument), generation: 0, swipe: 0 }
      entries.set(element, entry)
      entry.lease.runtime.animate(target, motion.from, { duration: 0 })
      entry.geometry = entry.lease.runtime.observeGeometry(target)
    }
    const current = entry
    const token = ++current.generation
    current.leaving = undefined
    current.swipe = 0
    current.playback = current.lease.runtime.animate(
      target,
      { opacity: 1, x: 0, y: 0, scale: 1 },
      motion.enter,
    )
    void current.playback.finished.then(() => {
      if (entries.get(element) !== current || current.generation !== token) return
      done()
      follow(element)
    })
  }
  function leave(element: Element, done: () => void) {
    // A retained page can be detached before Vue runs the leave; there is nothing to show.
    if (!element.isConnected) {
      release(element)
      done()
      return
    }
    const target = element as HTMLElement
    const motion = toastMotion(theme.value)
    let entry = entries.get(element)
    if (!entry) {
      entry = { lease: context.acquire(element.ownerDocument), generation: 0, swipe: 0 }
      entries.set(element, entry)
      entry.geometry = entry.lease.runtime.observeGeometry(target)
    }
    settle(element)
    const current = entry
    const token = ++current.generation
    current.leaving = done
    current.playback = current.swipe
      ? current.lease.runtime.animate(
          target,
          motion.away(current.swipe, target.offsetWidth) as Keyframes,
          motion.swipe,
        )
      : current.lease.runtime.animate(target, motion.to, motion.leave)
    void current.playback.finished.then(() => {
      if (entries.get(element) !== current || current.generation !== token) return
      current.leaving = undefined
      done()
      release(element)
    })
  }
  onScopeDispose(() => {
    for (const [element, { leaving }] of [...entries]) {
      release(element)
      leaving?.()
    }
  })
  return {
    css: false,
    appear: true,
    onEnter: enter,
    onLeave: leave,
    onAfterLeave: release,
    onEnterCancelled: (element: Element) => {
      const entry = entries.get(element)
      if (entry) entry.generation++
    },
    onLeaveCancelled: (element: Element) => {
      const entry = entries.get(element)
      if (!entry) return
      entry.generation++
      entry.leaving = undefined
    },
  }
}
