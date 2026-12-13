import { shallowRef, computed, watch, onActivated, onDeactivated, type VNode } from 'vue'
import {
  bindMotionSurface,
  motionSurfaceLifetime,
  resumeMotionSurface,
  suspendMotionSurface,
  type MotionSurface,
  type MotionSurfaceAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import { useConnectedMotion } from './connected-motion.js'
import { useMotionContext } from './motion-context.js'
import { surfaceFeatures } from './lazy-motion.js'
import { reviveDetachedEffects } from './detached-effects.js'

/** A declared non-press surface; Jolt owns connection and KeepAlive observation. */
export function useMotionSurface(
  surface: () => MotionSurface | undefined,
  plainText: () => boolean = () => false,
  context = useMotionContext(),
) {
  const element = shallowRef<HTMLElement>()
  const later = surfaceFeatures()
  const connected = computed(() => (surface() ? element.value : undefined))
  const initial = surface()
  // Read once: a cached view either keeps its surface's resources or releases them.
  const retained = initial !== undefined && motionSurfaceLifetime(initial) === 'retained'
  if (retained) {
    onDeactivated(() => {
      const reference = surface()
      if (reference) suspendMotionSurface(reference)
    })
    onActivated(() => {
      const reference = surface()
      if (reference) resumeMotionSurface(reference)
      reviveDetachedEffects(element.value)
    })
  }
  useConnectedMotion(
    connected,
    context,
    (runtime, target) => {
      // Responsive layout can resize a declared surface before an animation ends.
      // Keep Jolt's geometry lease alive until every playback has been released.
      let geometry: ReturnType<typeof runtime.observeGeometry> | undefined
      const display = target.ownerDocument.defaultView!.getComputedStyle(target).display
      if (!['inline', 'none', 'contents'].includes(display)) {
        runtime.set(target, { scale: 1 })
        geometry = runtime.observeGeometry(target)
      }
      let release: (() => void) | undefined
      let cancel = () => {}
      let stop: () => void
      try {
        stop = watch(
          surface,
          (reference) => {
            cancel()
            release?.()
            release = undefined
            if (reference)
              cancel = later(({ webMotionSurface }) => {
                release = bindMotionSurface(
                  reference,
                  retainedShapes(
                    webMotionSurface(
                      runtime,
                      target,
                      () => true,
                      runtime,
                      undefined,
                      undefined,
                      plainText,
                    ).adapter,
                    retained,
                  ),
                )
              })
          },
          { immediate: true, flush: 'post' },
        )
      } catch (error) {
        geometry?.dispose()
        throw error
      }
      return () => {
        stop()
        cancel()
        try {
          release?.()
        } finally {
          geometry?.dispose()
        }
      }
    },
    retained,
  )
  return {
    onVnodeMounted: (vnode: VNode) => {
      element.value = vnode.el as HTMLElement
    },
    onVnodeBeforeUnmount: () => {
      element.value = undefined
    },
  }
}

/** A retained shape or drawing pauses while KeepAlive detaches its view instead of stopping. */
function retainedShapes(adapter: MotionSurfaceAdapter, retained: boolean): MotionSurfaceAdapter {
  if (!retained) return adapter
  const { shape, drawing, use } = adapter
  return {
    ...adapter,
    ...(shape && {
      shape: (options) => shape({ ...options, unload: 'pause' } as typeof options),
    }),
    ...(drawing && {
      drawing: (options) => drawing({ ...options, unload: 'pause' } as typeof options),
    }),
    ...(use && {
      use: (setup) => use((child) => setup(retainedShapes(child, true))),
    }),
  }
}
