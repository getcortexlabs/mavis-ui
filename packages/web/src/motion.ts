import { onBeforeUnmount, shallowRef, watch, type Ref, type VNode } from 'vue'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { pressMotion, type MotionTheme, type MavisTheme } from '@getcortexlabs/mavis-core'
import {
  bindMotionSurface,
  motionCleanupError,
  type MotionSurface,
} from '@getcortexlabs/mavis-core/experimental'
import { webMotionSurface } from './motion-surface.js'
import { isMotionFeatureInstalled, prepareMotionRuntime } from './motion-features.js'
import { useMotionContext } from './motion-context.js'
import { useConnectedMotion } from './connected-motion.js'
import { attachPointerLight, type PointerLightState } from './pointer-light.js'

// Selectable Chip uses the same input and lifecycle contract.
export function pressStyle(scale: number) {
  return { '--m-press-scale': scale, '--m-press-duration': '120ms', '--m-press-ease': 'ease-out' }
}

/** Input belongs to Mavis; Jolt owns finite playback and the independent scale layer. */
export function attachWebPress(
  target: HTMLElement,
  runtime: WebRuntime,
  enabled: () => boolean,
  scale: () => number | Readonly<MotionTheme>,
  applicationSurface: () => boolean = () => false,
) {
  const window = target.ownerDocument.defaultView!
  const document = target.ownerDocument
  const abort = new window.AbortController()
  // A declared application surface can already own scale. Only these controls
  // need a second, named layer. Never defer input or replay a cancelled press.
  let layered = false
  let loading = false
  const prepareLayer = () => {
    if (layered || loading || !applicationSurface()) return
    if (isMotionFeatureInstalled('engine')) {
      prepareMotionRuntime(runtime)
      layered = true
      return
    }
    loading = true
    void import('@rafaelaugusto/jolt/web/engine').then(
      ({ fullEngine }) => {
        loading = false
        if (disposed || !applicationSurface() || !target.isConnected) return
        fullEngine(runtime)
        layered = true
        if (pressed && !blocked()) apply()
      },
      () => {
        loading = false
      },
    )
  }
  const reset = () => {
    runtime.animate(
      target,
      { scale: 1 },
      { duration: 0, ...(layered ? { layer: 'mavis-press' } : {}) },
    )
  }
  let pointer: number | undefined
  let key: string | undefined
  let pressed = false
  let used = false
  let disposed = false
  let playback: ReturnType<WebRuntime['animate']> | undefined
  let geometry: ReturnType<WebRuntime['observeGeometry']> | undefined
  const releaseGeometry = () => {
    geometry?.dispose()
    geometry = undefined
  }
  const observeGeometry = () => {
    prepareLayer()
    if (geometry) return
    // Claim only a fresh surface; later geometry changes keep its channels and clocks.
    if (!used) runtime.set(target, { scale: 1 })
    geometry = runtime.observeGeometry(target)
  }
  if (applicationSurface()) observeGeometry()
  const blocked = () => !enabled() || Boolean(target.closest('[inert], [aria-disabled="true"]'))
  // MCard's action is a sibling of its controls, but feedback still transforms the whole card.
  const ownsAction = (node: EventTarget | null) =>
    node === target ||
    (node instanceof window.Element &&
      node.parentElement === target &&
      node.classList.contains('m-card-action'))
  const apply = () => {
    const recipe = pressMotion(scale())[pressed ? 'pressed' : 'released']
    observeGeometry()
    if (applicationSurface() && !layered) return
    used = true
    const handle = runtime.animate(
      target,
      recipe[0],
      layered ? { ...recipe[1], layer: 'mavis-press' } : recipe[1],
    )
    playback = handle
    if (!pressed)
      void handle.finished.then((finished) => {
        if (!finished || disposed || pressed || playback !== handle) return
        if (applicationSurface()) return
        releaseGeometry()
        runtime.release(target)
        used = false
      })
  }
  // Only an active press needs global listeners. Thousands of idle buttons can share a
  // document without each observing every pointer move, scroll or keyboard release.
  let session: AbortController | undefined
  function releaseSession() {
    session?.abort()
    session = undefined
    pointer = undefined
    key = undefined
  }
  const cancel = () => {
    releaseSession()
    if (!pressed) return
    pressed = false
    apply()
  }
  const start = () => {
    session = new window.AbortController()
    const options = { signal: session.signal, capture: true, passive: true }
    window.addEventListener('blur', cancel, { ...options, capture: false })
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) cancel()
      },
      options,
    )
    if (key) {
      window.addEventListener(
        'keyup',
        (event) => {
          if (event.key === key) cancel()
        },
        options,
      )
      target.addEventListener('blur', cancel, options)
    } else {
      const end = (event: PointerEvent) => {
        if (event.pointerId === pointer) cancel()
      }
      window.addEventListener('pointerup', end, options)
      window.addEventListener('pointercancel', end, options)
      target.addEventListener('lostpointercapture', end, { ...options, capture: false })
      target.addEventListener(
        'pointerleave',
        (event) => {
          if (event.pointerType === 'mouse') end(event)
        },
        { ...options, capture: false },
      )
      window.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerId === pointer && !(event.buttons & 1)) cancel()
        },
        options,
      )
      document.addEventListener(
        'scroll',
        (event) => {
          if (
            event.target === document ||
            (event.target instanceof window.Node && event.target.contains(target))
          )
            cancel()
        },
        options,
      )
    }
    pressed = true
    apply()
  }
  target.addEventListener(
    'pointerdown',
    (event) => {
      if (event.defaultPrevented || blocked() || pressed || !event.isPrimary || event.button !== 0)
        return
      for (const node of event.composedPath()) {
        if (ownsAction(node)) break
        if (
          node instanceof window.Element &&
          node.matches(
            'button, a[href], input, select, textarea, [contenteditable], [role="button"]',
          )
        )
          return
      }
      pointer = event.pointerId
      start()
    },
    { signal: abort.signal, passive: true },
  )
  // Capture before the Card's keyboard activation handler prevents the default action.
  target.addEventListener(
    'keydown',
    (event) => {
      if (
        !ownsAction(event.target) ||
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        blocked() ||
        pressed ||
        ![' ', 'Enter'].includes(event.key)
      )
        return
      key = event.key
      start()
    },
    { signal: abort.signal, passive: true, capture: true },
  )
  return {
    observeGeometry,
    refresh() {
      if (blocked()) {
        pressed = false
        releaseSession()
        if (used) {
          reset()
          if (!applicationSurface()) {
            runtime.release(target)
            used = false
            playback = undefined
            releaseGeometry()
          }
        }
      } else if (pressed) apply()
    },
    dispose() {
      disposed = true
      releaseSession()
      abort.abort()
      if (used && target.isConnected) reset()
      releaseGeometry()
    },
  }
}

/** Decorative pointer layers of a pressable control. They share its runtime and lifetime. */
export interface PressLayers {
  /** Undefined keeps the control still; read again whenever its result changes. */
  light(): { className: string; lift?: string } | undefined
  onState?(state: PointerLightState, runtime: WebRuntime, host: HTMLElement): void
  /** Runs with the connected control; the returned cleanup runs before its release. */
  onAttach?(runtime: WebRuntime, host: HTMLElement): () => void
}

export function usePressFeedback(
  enabled: () => boolean,
  theme: Readonly<Ref<MavisTheme>>,
  surface?: () => MotionSurface | undefined,
  motionEnabled: () => boolean = enabled,
  layers?: PressLayers,
) {
  const element = shallowRef<HTMLElement | null>(null)
  const context = useMotionContext()
  let attached: HTMLElement | undefined
  let runtime: WebRuntime | undefined
  let feedback: ReturnType<typeof attachWebPress> | undefined
  let unbind: (() => void) | undefined
  let application: ReturnType<typeof webMotionSurface> | undefined
  let light: ReturnType<typeof attachPointerLight> | undefined
  let detach: (() => void) | undefined
  const illuminate = () => {
    light?.dispose()
    light = undefined
    const options = layers?.light()
    const host = runtime,
      target = attached
    if (!options || !host || !target) return
    light = attachPointerLight(host, target, enabled, {
      ...options,
      onState: (state) => layers?.onState?.(state, host, target),
    })
  }
  const release = () => {
    const cleanup = unbind,
      press = feedback,
      host = runtime,
      target = attached,
      lit = light,
      detached = detach
    light = undefined
    detach = undefined
    unbind = undefined
    application = undefined
    feedback = undefined
    attached = undefined
    runtime = undefined
    const errors: unknown[] = []
    for (const dispose of [
      cleanup,
      detached,
      () => lit?.dispose(),
      () => press?.dispose(),
      () => {
        if (target) host?.release(target)
      },
    ]) {
      try {
        dispose?.()
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length) throw motionCleanupError(errors, 'Web motion presentation cleanup failed.')
  }
  const bind = () => {
    unbind?.()
    unbind = undefined
    const target = element.value
    const current = runtime
    if (target && current && surface?.()) {
      try {
        feedback?.observeGeometry()
        application = webMotionSurface(current, target, motionEnabled)
        unbind = bindMotionSurface(surface()!, application.adapter)
      } catch (error) {
        release()
        throw error
      }
    }
  }
  useConnectedMotion(element, context, (host, target) => {
    runtime = host
    attached = target
    try {
      feedback = attachWebPress(
        target,
        runtime,
        enabled,
        () => theme.value.motion,
        () => Boolean(surface?.()),
      )
      bind()
      detach = layers?.onAttach?.(host, target)
      illuminate()
    } catch (error) {
      release()
      throw error
    }
    return release
  })
  watch([enabled, () => theme.value.motion], () => feedback?.refresh(), {
    flush: 'pre',
  })
  if (layers) {
    watch(() => layers.light()?.className, illuminate, { flush: 'post' })
    watch(enabled, () => light?.refresh(), { flush: 'post' })
  }
  watch(() => surface?.(), bind, { flush: 'post' })
  watch(motionEnabled, () => application?.refresh(), { flush: 'sync' })
  onBeforeUnmount(release)
  return {
    onVnodeMounted: (vnode: VNode) => {
      element.value = vnode.el as HTMLElement
    },
    onVnodeBeforeUnmount: () => {
      element.value = null
      release()
    },
  }
}
