import { inject, onActivated, onBeforeUnmount, onDeactivated, onMounted } from 'vue'
import { motionContextKey, type WebMotionContext } from './motion-context.js'

// A standalone component or app-level router has no region runtime to consult.
const systemPreference = (document: Document) =>
  document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')

/**
 * The effective preference of the region's runtime: the system's, unless the runtime was
 * configured to always or never reduce. The lease keeps that runtime alive while observed.
 */
export function followReducedMotion(
  context: WebMotionContext | undefined,
  document: Document,
  changed: () => void,
) {
  if (!context) {
    const media = systemPreference(document)
    media?.addEventListener('change', changed)
    return {
      get reduced() {
        return media?.matches ?? false
      },
      release: () => media?.removeEventListener('change', changed),
    }
  }
  const lease = context.acquire(document)
  let last = lease.runtime.reducedMotion()
  let off: (() => void) | undefined = lease.runtime.onReducedMotion((reduced) => {
    last = reduced
    changed()
  })
  return {
    get reduced() {
      return off ? (last = lease.runtime.reducedMotion()) : last
    },
    release() {
      if (!off) return
      last = lease.runtime.reducedMotion()
      off()
      off = undefined
      lease.release()
    },
  }
}

/** Shared controls bind in setup. One-off arrivals borrow only for the duration of a read. */
export const webMotionPreference = {
  useReducedMotion(settle?: () => void) {
    const context = inject(motionContextKey, undefined)
    let preference: ReturnType<typeof followReducedMotion> | undefined
    if (settle) {
      const start = () => {
        preference ??= followReducedMotion(context, document, () => {
          if (preference?.reduced) settle()
        })
      }
      const stop = () => {
        preference?.release()
        preference = undefined
      }
      onMounted(start)
      onActivated(start)
      onDeactivated(stop)
      onBeforeUnmount(stop)
    }
    return () => {
      if (preference) return preference.reduced
      if (typeof document === 'undefined') return false
      if (!context) return systemPreference(document)?.matches ?? false
      const lease = context.acquire(document)
      try {
        return lease.runtime.reducedMotion()
      } finally {
        lease.release()
      }
    }
  },
}
