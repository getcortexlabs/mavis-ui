import type { WebInteractiveNavigation, WebRuntime } from '@rafaelaugusto/jolt/web'
import { interactiveNavigation } from '@rafaelaugusto/jolt/web/interactive-navigation'
import type { MotionTheme, NavigationTransition } from '@getcortexlabs/mavis-core'
import type { WebNavigationRouter } from './router-navigation.js'

type Playback = ReturnType<WebRuntime['animate']>
type Pose = { opacity: number; x: number }

/** Dedicated route wrapper. Never release a document root or a nested component's surfaces. */
export function routePlayback(
  runtime: () => WebRuntime,
  policy: NavigationTransition,
  theme: () => Readonly<MotionTheme>,
) {
  let active: { target: HTMLElement; playback: Playback } | undefined
  function reset() {
    const previous = active
    active = undefined
    if (previous) {
      runtime().release(previous.target)
    }
  }
  return {
    reset,
    get running() {
      return Boolean(active)
    },
    pose(): Pose | undefined {
      const target = active?.target
      if (!target?.isConnected) return
      const view = target.ownerDocument.defaultView!
      const style = view.getComputedStyle(target)
      return {
        opacity: Number(style.opacity),
        x: style.transform === 'none' ? 0 : new view.DOMMatrixReadOnly(style.transform).m41,
      }
    },
    enter(target: HTMLElement | null, backwards: boolean, previous?: Pose) {
      if (!target?.isConnected || target === target.ownerDocument.documentElement) return reset()
      const motion = theme()
      const duration = policy.duration ?? (backwards ? motion.exitDuration : motion.enterDuration)
      if (!duration) return reset()
      const slide = policy.name === 'slide'
      const pose = this.pose() ?? previous
      const x = pose?.x ?? (backwards ? -1 : 1) * motion.enterOffset * 2
      // A reused outlet can have a different size after routing. Read the
      // displayed pose first, then replace its surface in the same frame.
      reset()
      const playback = runtime().animate(
        target,
        { opacity: [pose?.opacity ?? 0, 1], ...(slide ? { x: [x, 0] } : {}) },
        { type: 'tween', duration, ease: motion.ease },
      )
      active = { target, playback }
      void playback.finished.then(() => {
        if (active?.playback === playback) reset()
      })
    },
  }
}

export interface EdgeSwipeOptions {
  /** In CSS pixels from the left of the route wrapper. Defaults to 32. */
  edgeWidth?: number
  /** By default Vue Router's history must contain a previous in-app entry. */
  canGoBack?: () => boolean
}

export function routeSwipe(
  document: Document,
  router: WebNavigationRouter,
  runtime: () => WebRuntime,
  outlet: () => HTMLElement | null,
  allowed: () => boolean,
  options: EdgeSwipeOptions,
) {
  const view = document.defaultView!
  const edgeWidth = options.edgeWidth ?? 32
  if (!Number.isFinite(edgeWidth) || edgeWidth <= 0)
    throw new RangeError('Navigation edgeWidth must be positive and finite.')
  let gesture: WebInteractiveNavigation | undefined
  let result: ((accepted: boolean) => void) | undefined
  let contact: number | undefined
  let surface: HTMLElement | undefined
  function reset() {
    result?.(false)
    // Release the surface first so cleanup cannot reapply stale geometry when a guard or page changes its size.
    if (surface) runtime().release(surface)
    gesture = undefined
    surface = undefined
    contact = undefined
  }
  const editable =
    'input:not([type="checkbox"]):not([type="radio"]),textarea,select,[contenteditable]:not([contenteditable="false"])'
  function down(event: PointerEvent) {
    if (
      gesture ||
      event.pointerType !== 'touch' ||
      !event.isPrimary ||
      event.defaultPrevented ||
      !allowed() ||
      !(event.target instanceof view.Element) ||
      event.target.closest(editable + ',input,button,label,a,[data-mavis-no-swipe]') ||
      document.activeElement?.matches(editable)
    )
      return
    // Leave Safari's own history swipe alone in browser tabs, including iOS WebKit shells.
    const ios =
      /iP(hone|ad|od)/.test(view.navigator.userAgent) ||
      (view.navigator.platform === 'MacIntel' && view.navigator.maxTouchPoints > 1)
    if (
      ios &&
      !view.matchMedia('(display-mode: standalone)').matches &&
      !(view.navigator as Navigator & { standalone?: boolean }).standalone
    )
      return
    const canGoBack =
      options.canGoBack?.() ?? typeof router.options?.history?.state.back === 'string'
    const target = outlet()
    if (!canGoBack || !target?.isConnected || !target.contains(event.target)) return
    const rect = target.getBoundingClientRect()
    const x = event.clientX - rect.left
    if (x < 0 || x > edgeWidth || !rect.width) return
    // Capture precedes Jolt's bubble listener. Ordinary presses, selections and scrolls
    // never install a recognizer or capture a pointer.
    contact = event.pointerId
    const handle = interactiveNavigation(runtime(), target, {
      axis: 'x',
      edgeWidth,
      distance: rect.width,
      commit({ signal }) {
        return new Promise<boolean>((resolve) => {
          const cancel = () => finish(false)
          const finish = (accepted: boolean) => {
            signal.removeEventListener('abort', cancel)
            if (result === finish) result = undefined
            resolve(accepted)
          }
          result = finish
          signal.addEventListener('abort', cancel, { once: true })
          // Vue Router back() returns void. Only afterEach confirms the guard result.
          try {
            void Promise.resolve(router.back()).catch(cancel)
          } catch {
            cancel()
          }
        })
      },
      onState(state) {
        if (state === 'idle' || state === 'completed' || state === 'disposed')
          queueMicrotask(() => {
            if (gesture === handle) reset()
          })
      },
    })
    surface = target
    gesture = handle
    runtime().observeGeometry(target)
  }
  function end(event: PointerEvent) {
    if (event.pointerId !== contact) return
    queueMicrotask(() => {
      if (gesture?.state === 'idle') reset()
    })
  }
  document.addEventListener('pointerdown', down, true)
  view.addEventListener('pointerup', end, true)
  view.addEventListener('pointercancel', end, true)
  return {
    get committing() {
      return Boolean(result)
    },
    reset,
    confirm(accepted: boolean) {
      result?.(accepted)
    },
    dispose() {
      reset()
      document.removeEventListener('pointerdown', down, true)
      view.removeEventListener('pointerup', end, true)
      view.removeEventListener('pointercancel', end, true)
    },
  }
}
