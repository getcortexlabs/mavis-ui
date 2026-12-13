import { ErrorCodes, getCurrentInstance, handleError } from 'vue'

/**
 * Motion features that load with their first use in a document. Once loaded, later uses run
 * synchronously, so only the first declared surface or region waits. Surfaces and regions are
 * already available asynchronously, on mount or load, so waiting keeps their contract.
 */
export function lazyMotion<T>(load: () => Promise<T>) {
  let loaded: T | undefined
  let pending: Promise<T> | undefined
  /** Call during setup. The returned function runs `use` with the module and returns a cancel. */
  return () => {
    const instance = getCurrentInstance()
    return (use: (module: T) => void): (() => void) => {
      if (loaded) {
        use(loaded)
        return () => {}
      }
      let cancelled = false
      pending ??= load().then(
        (module) => (loaded = module),
        (error) => {
          pending = undefined
          throw error
        },
      )
      pending
        .then((module) => {
          if (!cancelled) use(module)
        })
        .catch((error) => handleError(error, instance, ErrorCodes.SCHEDULER))
      return () => {
        cancelled = true
      }
    }
  }
}

export const surfaceFeatures = lazyMotion(() => import('./motion-surface.js'))
export const regionFeatures = lazyMotion(() => import('./region-adapter.js'))
