import { onScopeDispose } from 'vue'
import { componentMotion, overlayMotion, overlayOrigin } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { useMotionContext } from './motion-context.js'

/**
 * Vue transition hooks for an overlay that grows out of its trigger. `grows` decides per
 * presentation; without a known trigger the overlay keeps the plain lift-and-fade entrance.
 * The caller places the pivot with `pivot()` (inline transform-origin) before or while it plays.
 */
export function useOverlayTransition(options: {
  grows: (element: Element) => boolean
  offset: number
  keepOpaque?: boolean
}) {
  const { theme } = useMavisTheme()
  const context = useMotionContext()
  const entries = new Map<
    Element,
    {
      lease: ReturnType<typeof context.acquire>
      playback?: ReturnType<WebRuntime['animate']>
      geometry?: ReturnType<WebRuntime['observeGeometry']>
      generation: number
      grows: boolean
      leaving?: () => void
    }
  >()
  function release(element: Element) {
    const entry = entries.get(element)
    if (!entry) return
    entries.delete(element)
    entry.generation++
    entry.playback?.stop()
    entry.lease.runtime.release(element as HTMLElement)
    entry.geometry?.dispose()
    entry.lease.release()
  }
  function play(element: Element, done: () => void, entering: boolean) {
    // A cached view can be detached before Vue runs its transition; settle without motion.
    if (!element.isConnected) {
      release(element)
      done()
      return
    }
    const target = element as HTMLElement
    const recipe = overlayMotion(theme.value)
    let entry = entries.get(element)
    const fresh = !entry
    if (!entry) {
      entry = {
        lease: context.acquire(element.ownerDocument),
        generation: 0,
        grows: options.grows(element),
      }
      entries.set(element, entry)
      if (entering) {
        entry.lease.runtime.animate(
          target,
          entry.grows
            ? { ...recipe.from, opacity: options.keepOpaque ? 1 : recipe.from.opacity }
            : { opacity: 0, y: options.offset },
          { duration: 0 },
        )
        // Placement, wrapping and the pivot itself can change while the overlay is shown.
        entry.geometry = entry.lease.runtime.observeGeometry(target)
      }
    }
    const token = ++entry.generation
    entry.leaving = entering ? undefined : done
    entry.playback = entry.lease.runtime.animate(
      target,
      entering
        ? { opacity: 1, y: 0, scale: 1 }
        : entry.grows
          ? { ...recipe.to, opacity: options.keepOpaque ? 1 : recipe.to.opacity }
          : { opacity: 0, y: options.offset / 2 },
      entering
        ? entry.grows
          ? recipe.enter
          : componentMotion(theme.value, 'overlay')
        : entry.grows
          ? recipe.leave
          : { duration: theme.value.motion.exitDuration },
    )
    // Vue can start with a leave (for example when appear is suppressed by its parent).
    if (fresh && !entering) entry.geometry = entry.lease.runtime.observeGeometry(target)
    void entry.playback.finished.then(() => {
      const current = entries.get(element)
      if (current !== entry || current.generation !== token) return
      current.leaving = undefined
      done()
      if (!entering) release(element)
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
    onEnter: (element: Element, done: () => void) => play(element, done, true),
    onLeave: (element: Element, done: () => void) => play(element, done, false),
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

/** Write the overlay's pivot at the trigger's center (clamped to the overlay's box). */
export function pivot(overlay: HTMLElement, trigger: DOMRect | undefined, box?: DOMRect) {
  const panel = box ?? overlay.getBoundingClientRect()
  if (!trigger || !trigger.width || !trigger.height || !panel.width || !panel.height) return false
  const { x, y } = overlayOrigin(trigger, panel)
  const value = `${Math.round(x)}px ${Math.round(y)}px`
  if (overlay.style.transformOrigin !== value) overlay.style.transformOrigin = value
  return true
}

const presses = new WeakMap<Document, { users: number; last?: WeakRef<Element>; at: number }>()
function pressed(event: Event) {
  const record = presses.get((event.target as Node | null)?.ownerDocument ?? document)
  if (!record || !(event.target instanceof Element)) return
  record.last = new WeakRef(event.target)
  record.at = event.timeStamp
}

/**
 * Safari does not focus a clicked button, so a dialog cannot learn its opener from focus.
 * Remember the last pressed element for the overlays that are mounted.
 */
export function trackPresses(owner: Document) {
  let record = presses.get(owner)
  if (!record) {
    record = { users: 0, at: 0 }
    presses.set(owner, record)
    owner.addEventListener('pointerdown', pressed, { capture: true, passive: true })
  }
  record.users++
  let released = false
  return {
    recent(window = 1500) {
      const current = presses.get(owner)
      const element = current?.last?.deref()
      if (!current || !element?.isConnected) return undefined
      const now = owner.defaultView?.performance.now() ?? 0
      return now - current.at <= window ? element : undefined
    },
    release() {
      if (released) return
      released = true
      const current = presses.get(owner)
      if (!current || --current.users > 0) return
      owner.removeEventListener('pointerdown', pressed, { capture: true })
      presses.delete(owner)
    },
  }
}
