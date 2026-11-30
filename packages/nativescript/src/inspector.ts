import { getCurrentScope, onScopeDispose } from 'vue'
import {
  motionPlaybackAdapter,
  motionPlaybackSurfaceAdapter,
  motionSurfaceAdapter,
  regionState,
  type MotionControlledPlayback,
  type MotionSurface,
  type MotionRegion,
} from '@getcortexlabs/mavis-core/experimental'
import {
  createMotionInspector,
  inspectorSpring,
  type InspectorSpring,
  type MotionInspector,
} from '@rafaelaugusto/jolt/inspector'
import { assertNativeRegion, nativeSurfaceTarget } from './native/motion-region.js'

export type MavisNativeInspector = Pick<MotionInspector, 'read' | 'select'> & {
  watch(id: string, surface: MotionSurface): () => void
  track(id: string, playback: MotionControlledPlayback): () => void
  control(id: string, command: 'pause' | 'play' | 'seek' | 'stop', progress?: number): void
  tune(
    spring: InspectorSpring,
    apply: (settings: ReturnType<typeof inspectorSpring>) => void,
  ): ReturnType<typeof inspectorSpring>
}
export { inspectorSpring }
/** Native sampling is explicitly selected; normal components install no inspector. */
export function inspectMavisMotion(
  region: MotionRegion,
  options: { development: true; capacity?: number },
  setup: (inspector: MavisNativeInspector) => void | (() => void),
) {
  if (options.development !== true)
    throw new TypeError('Motion inspection requires development: true.')
  const stop = region.onAvailable(() => {
    const owner = regionState(region).adapter
    const inspector = createMotionInspector(options)
    const tracks = new Map<string, MotionControlledPlayback>()
    const stops = new Set<() => void>()
    let disposed = false
    const live = () => {
      if (disposed) throw new Error('Motion inspector is disposed.')
    }
    const validId = (id: string) => {
      live()
      if (!/^[A-Za-z][\w.-]{0,63}$/.test(id))
        throw new TypeError('Use a non-personal ASCII inspector ID.')
    }
    let cleanup: void | (() => void)
    const close = () => {
      if (disposed) return
      disposed = true
      try {
        cleanup?.()
      } finally {
        for (const off of stops) off()
        tracks.clear()
        inspector.dispose()
      }
    }
    try {
      cleanup = setup({
        read: inspector.read,
        select: inspector.select,
        watch(id, surface) {
          validId(id)
          const off = surface.onAvailable(() => {
            const target = nativeSurfaceTarget(motionSurfaceAdapter(surface))
            assertNativeRegion(owner, target)
            return inspector.watch(target, id)
          })
          const release = () => {
            if (stops.delete(release)) off()
          }
          stops.add(release)
          return release
        },
        track(id, handle) {
          validId(id)
          if (tracks.has(id) || tracks.size >= 32)
            throw new RangeError('Use up to 32 unique playback IDs.')
          assertNativeRegion(owner, nativeSurfaceTarget(motionPlaybackSurfaceAdapter(handle)))
          tracks.set(id, handle)
          const release = () => {
            if (tracks.get(id) === handle) tracks.delete(id)
          }
          void handle.finished.then(release, release)
          return release
        },
        control(id, command, progress) {
          live()
          const handle = tracks.get(id)
          if (!handle) throw new TypeError('Track application playback before editing it.')
          if (command === 'stop') handle.stop()
          else if (command === 'play' || command === 'pause' || command === 'seek') {
            if (
              command === 'seek' &&
              (progress === undefined || !Number.isFinite(progress) || progress < 0 || progress > 1)
            )
              throw new RangeError('Seek progress is 0–1.')
            inspector.control(
              motionPlaybackAdapter(handle) as Parameters<MotionInspector['control']>[0],
              command,
              progress,
            )
          } else throw new TypeError('Unsupported inspector command.')
        },
        tune(spring, apply) {
          live()
          const settings = inspectorSpring(spring)
          apply({ ...settings })
          return settings
        },
      })
    } catch (error) {
      close()
      throw error
    }
    return close
  })
  if (getCurrentScope()) onScopeDispose(stop)
  return stop
}
