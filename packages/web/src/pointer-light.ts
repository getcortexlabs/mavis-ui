import type { WebRuntime } from '@rafaelaugusto/jolt/web'

export type PointerLightState = 'rest' | 'hover' | 'press'

const nested =
  'button, a[href], input, select, textarea, label, [contenteditable]:not([contenteditable="false"]), [role="button"]'

/**
 * A decorative light that follows the pointer over its host, on private layers only: the host
 * keeps its own transform, paint, children and application surface. The layers are created by
 * the first qualifying input, so an idle control costs its listeners and nothing else, and its
 * rendered markup is the same with or without them.
 */
export function attachPointerLight(
  runtime: WebRuntime,
  host: HTMLElement,
  enabled: () => boolean,
  options: {
    className: string
    lift?: string
    onState?: (state: PointerLightState) => void
  },
) {
  const document = host.ownerDocument
  const view = document.defaultView!
  let colors: MediaQueryList | undefined
  const forced = () => (colors ??= view.matchMedia('(forced-colors: active)')).matches
  const abort = new view.AbortController()
  let resources: { container: HTMLElement; light: HTMLElement } | undefined
  let tracking: (() => void) | undefined
  let generation = 0
  let shadow: HTMLElement | undefined
  let lifted = false
  let lit = false
  let hovered = false
  let pointer: number | undefined
  let key: string | undefined
  let focused = false
  let state: PointerLightState = 'rest'
  let disposed = false
  let failed = false
  let attention: AbortController | undefined

  const layer = (className: string, child: boolean) => {
    const element = document.createElement('span')
    element.className = className
    element.setAttribute('aria-hidden', 'true')
    if (child) element.append(document.createElement('span'))
    host.append(element)
    return element
  }
  const quietly = (work: () => void) => {
    try {
      work()
    } catch {
      // A detached or reclaimed layer has nothing left to release.
    }
  }
  const stopTracking = () => {
    generation++
    if (tracking) quietly(tracking)
    tracking = undefined
  }
  const drop = () => {
    stopTracking()
    if (!resources) return
    const { container, light } = resources
    resources = undefined
    lit = false
    quietly(() => runtime.release(light))
    container.remove()
  }
  const dropShadow = () => {
    if (!shadow) return
    const target = shadow
    shadow = undefined
    lifted = false
    quietly(() => runtime.release(target))
    target.remove()
  }
  // A text-only update of the host replaces every child, including these layers.
  const prune = () => {
    if (resources && !resources.container.isConnected) drop()
    if (shadow && !shadow.isConnected) dropShadow()
  }
  const blocked = () =>
    disposed || !enabled() || Boolean(host.closest('[inert], [aria-disabled="true"]'))
  function ensure() {
    if (resources) return resources
    if (forced()) return
    const container = layer(options.className, true)
    const light = container.firstElementChild as HTMLElement
    const size = Math.round(Math.min(420, Math.max(120, host.offsetHeight * 2.4)))
    container.style.setProperty('--m-light-size', `${size}px`)
    runtime.set(light, { opacity: 0 })
    resources = { container, light }
    return resources
  }
  // Paint the first contact immediately. Only hover needs the pointer feature,
  // and only the current hover may bind when its code arrives.
  function place(event: PointerEvent) {
    if (failed) return
    try {
      prune()
      const owned = ensure()
      if (!owned) return
      const box = host.getBoundingClientRect()
      if (!box.width || !box.height) return
      const x = (event.clientX - box.left) / box.width
      const y = (event.clientY - box.top) / box.height
      runtime.set(owned.light, { x: x * host.offsetWidth, y: y * host.offsetHeight })
      if (event.pointerType === 'touch' || runtime.reducedMotion()) return
      const point = { x: event.clientX, y: event.clientY }
      const current = ++generation
      void import('./pointer-tracking.js')
        .then(({ trackLight }) => {
          if (
            generation !== current ||
            blocked() ||
            !hovered ||
            forced() ||
            runtime.reducedMotion() ||
            !owned.light.isConnected
          )
            return
          tracking = trackLight(runtime, host, owned.light, point)
        })
        .catch(() => {
          // A missing chunk or unsupported input geometry leaves the first highlight in place.
        })
    } catch {
      failed = true
      drop()
    }
  }
  function shine(on: boolean) {
    if (lit === on || !resources) return
    lit = on
    runtime.animate(resources.light, { opacity: on ? 1 : 0 }, { duration: on ? 140 : 260 })
  }
  function lift(on: boolean) {
    if (!options.lift || forced() || lifted === on) return
    if (!shadow) {
      shadow = layer(options.lift, false)
      runtime.set(shadow, { opacity: 0 })
    } else runtime.refresh(shadow)
    lifted = on
    runtime.animate(shadow, { opacity: on ? 1 : 0 }, { duration: on ? 180 : 240 })
  }
  function update() {
    prune()
    const stopped = blocked()
    if (stopped || !hovered) stopTracking()
    const pressed = !stopped && (pointer !== undefined || key !== undefined)
    const next: PointerLightState = pressed ? 'press' : !stopped && hovered ? 'hover' : 'rest'
    shine(!stopped && (hovered || pointer !== undefined))
    lift(!stopped && !pressed && (hovered || focused))
    if (next !== state) {
      state = next
      options.onState?.(next)
    }
  }
  // Window input is observed only while this host is hovered, pressed or focused.
  function attend() {
    const engaged = hovered || focused || pointer !== undefined || key !== undefined
    if (!engaged) {
      attention?.abort()
      attention = undefined
      return
    }
    if (attention) return
    attention = new view.AbortController()
    const options = { signal: attention.signal, capture: true, passive: true }
    const end = (event: Event) => {
      if ((event as PointerEvent).pointerId !== pointer) return
      pointer = undefined
      sync()
    }
    view.addEventListener('pointerup', end, options)
    view.addEventListener('pointercancel', end, options)
    view.addEventListener(
      'keyup',
      (event) => {
        if (event.key !== key) return
        key = undefined
        sync()
      },
      options,
    )
    view.addEventListener(
      'blur',
      () => {
        pointer = undefined
        key = undefined
        hovered = false
        sync()
      },
      { signal: attention.signal, passive: true },
    )
  }
  // Decoration never interrupts the control: a surface Jolt refuses simply stays unlit.
  function sync() {
    if (disposed) return
    attend()
    if (failed) return
    try {
      update()
    } catch {
      failed = true
      drop()
      dropShadow()
    }
  }
  const owns = (event: Event) => {
    for (const node of event.composedPath()) {
      if (node === host) return true
      if (
        node instanceof view.Element &&
        node.parentElement === host &&
        node.classList.contains('m-card-action')
      )
        return true
      if (node instanceof view.Element && node.matches(nested)) return false
    }
    return false
  }
  const listen = <T extends Event>(
    node: EventTarget,
    type: string,
    callback: (event: T) => void,
    capture = false,
  ) =>
    node.addEventListener(type, callback as EventListener, {
      signal: abort.signal,
      capture,
      passive: true,
    })
  const hovering = (event: PointerEvent) => event.pointerType !== 'touch'
  listen(host, 'pointerenter', (event: PointerEvent) => {
    if (!hovering(event) || blocked() || hovered) return
    hovered = true
    place(event)
    sync()
  })
  listen(host, 'pointerleave', (event: PointerEvent) => {
    if (!hovering(event)) return
    hovered = false
    sync()
  })
  listen(host, 'pointerdown', (event: PointerEvent) => {
    if (blocked() || pointer !== undefined || !event.isPrimary || event.button !== 0) return
    if (!owns(event)) return
    if (!hovered) place(event)
    pointer = event.pointerId
    sync()
  })
  listen(
    host,
    'keydown',
    (event: KeyboardEvent) => {
      if (event.repeat || key || blocked() || ![' ', 'Enter'].includes(event.key) || !owns(event))
        return
      key = event.key
      sync()
    },
    true,
  )
  listen(host, 'focusin', (event: FocusEvent) => {
    const target = event.target
    focused =
      target instanceof view.Element &&
      (target === host || target.classList.contains('m-card-action')) &&
      target.matches(':focus-visible')
    sync()
  })
  listen(host, 'focusout', () => {
    focused = false
    key = undefined
    sync()
  })
  return {
    refresh: sync,
    dispose() {
      if (disposed) return
      disposed = true
      abort.abort()
      attention?.abort()
      drop()
      dropShadow()
    },
  }
}
