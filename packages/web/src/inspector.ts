import { getCurrentScope, onScopeDispose } from 'vue'
import {
  motionPlaybackAdapter,
  motionPlaybackSurfaceAdapter,
  motionSurfaceAdapter,
  regionState,
  type MotionControlledPlayback,
  type MotionRegion,
  type MotionSurface,
} from '@getcortexlabs/mavis-core/experimental'
import { createMotionInspector, type WebMotionInspector } from '@rafaelaugusto/jolt/web/inspector'
import { webRegion } from './motion-region.js'
import { diagnostics, webRegionDiagnostics } from './features/diagnostics.js'
import { installMotionFeatures } from './motion-features.js'
import { webSurfaceTarget } from './motion-surface.js'

installMotionFeatures([diagnostics])

export { inspectorSpring } from '@rafaelaugusto/jolt/web/inspector'

export type MavisWebInspector = Pick<
  WebMotionInspector,
  'sample' | 'samples' | 'plot' | 'clearSamples' | 'control' | 'read' | 'tune'
> & {
  watch(id: string, surface: MotionSurface): () => void
  track(id: string, playback: MotionControlledPlayback): () => void
}

/** Installs pull-only tools for the region's current presentation; SSR does not run setup. */
export function inspectMavisMotion(
  region: MotionRegion,
  options: { development: true; capacity?: number },
  setup: (inspector: MavisWebInspector) => void | (() => void),
) {
  if (options.development !== true)
    throw new TypeError('Motion inspection requires development: true.')
  const stop = region.onAvailable(() => {
    const { target, runtime } = webRegion(regionState(region).adapter)
    const shared = webRegionDiagnostics(runtime)
    const inspector = createMotionInspector(target.ownerDocument, runtime, {
      ...options,
      diagnostics: shared?.control,
    })
    const cleanups = new Set<() => void>()
    let disposed = false
    let releaseApp: void | (() => void)
    function close() {
      if (disposed) return
      disposed = true
      shared?.releasing.delete(close)
      try {
        releaseApp?.()
      } finally {
        for (const off of cleanups) off()
        inspector.dispose()
      }
    }
    const own = (off: () => void) => {
      const release = () => {
        if (cleanups.delete(release)) off()
      }
      cleanups.add(release)
      return release
    }
    const check = (adapter: ReturnType<typeof motionSurfaceAdapter>) => {
      if (disposed) throw new Error('Motion inspector is disposed.')
      const entry = webSurfaceTarget(adapter)
      if (entry.runtime !== runtime || !target.contains(entry.target))
        throw new TypeError('Use a declared surface inside the inspected region.')
      return entry.target
    }
    const registrations = new Map<string, { element: WeakRef<HTMLElement>; release(): void }>()
    function checkRegistered(id: string) {
      const registration = registrations.get(id)
      if (registration && !target.contains(registration.element.deref() ?? null))
        registration.release()
    }
    function register(id: string, element: HTMLElement, attach: () => () => void) {
      checkRegistered(id)
      const off = attach()
      const release = own(() => {
        if (registrations.get(id)?.release === release) registrations.delete(id)
        off()
      })
      registrations.set(id, { element: new WeakRef(element), release })
      return release
    }
    try {
      shared?.releasing.add(close)
      releaseApp = setup({
        sample(id, ...args) {
          checkRegistered(id)
          return inspector.sample(id, ...args)
        },
        samples: inspector.samples,
        plot: inspector.plot,
        clearSamples: inspector.clearSamples,
        read() {
          for (const id of registrations.keys()) checkRegistered(id)
          return inspector.read()
        },
        control(id, ...args) {
          checkRegistered(id)
          inspector.control(id, ...args)
        },
        tune: inspector.tune,
        watch(id, surface) {
          if (disposed) throw new Error('Motion inspector is disposed.')
          return own(
            surface.onAvailable(() => {
              const element = check(motionSurfaceAdapter(surface))
              return register(id, element, () => inspector.watch(element, id))
            }),
          )
        },
        track(id, playback) {
          const element = check(motionPlaybackSurfaceAdapter(playback))
          const raw = motionPlaybackAdapter(playback) as Parameters<WebMotionInspector['track']>[0]
          const release = register(id, element, () => inspector.track(raw, id))
          void playback.finished.then(release, release)
          return release
        },
      })
      if (disposed) releaseApp?.()
    } catch (error) {
      close()
      throw error
    }
    return close
  })
  if (getCurrentScope()) onScopeDispose(stop)
  return stop
}
