// A component accepts a surface without having to construct one. Keep the
// renderer's attachment path independent of effect factories and validation.
import type {
  MotionSurface,
  MotionSurfaceAdapter,
  MotionPlayback,
  MotionBinding,
  MotionHapticStyle,
} from './experimental.js'
import type { MotionSurfaceLifetime } from './experimental-drawing.js'
import { motionCleanupError } from './motion-errors.js'

export type Resource = { dispose(): void }
export type DecorationKind = 'particles' | 'confetti'
export type Binding = {
  adapter: MotionSurfaceAdapter
  active: Set<MotionPlayback>
  resources: Set<Resource>
  decorations?: Partial<Record<DecorationKind, MotionBinding>>
  cleanup: Set<() => void>
  valid: boolean
  context: object
  children: Set<MotionSurface>
}
export const bindings = new WeakMap<MotionSurface, Binding | undefined>()
// Only private siblings created by a component can share numeric channels. Arbitrary
// application surfaces retain their independent ownership and lifetime checks.
export const siblingContexts = new WeakMap<MotionSurface, object>()
/** Renderer bridge; the identity has no platform object in it. */
export function motionSurfaceAdapter(surface: MotionSurface): MotionSurfaceAdapter {
  const binding = bindings.get(surface)
  if (!binding?.valid) throw new Error('Motion surface is unavailable.')
  return binding.adapter
}

/** Only optional component cues may be omitted. An app's own options go through unchanged. */
export function componentHaptic(surface: MotionSurface, haptic?: MotionHapticStyle) {
  if (!haptic) return {}
  const adapter = bindings.get(surface)?.adapter
  if (!adapter?.componentImpact) return { haptic }
  adapter.componentImpact(haptic)
  return {}
}
export const setups = new WeakMap<MotionSurface, Set<() => void | (() => void)>>()
export const lifetimes = new WeakMap<MotionSurface, MotionSurfaceLifetime>()
/** Renderer bridge: whether a cached view keeps this surface's resources. */
export function motionSurfaceLifetime(surface: MotionSurface): MotionSurfaceLifetime {
  return lifetimes.get(surface) ?? 'presentation'
}
type Suspendable = { suspended: boolean; suspend(): void; resume(): void }
const held = new WeakMap<object, Set<Suspendable>>()
const suspendable = (resource: object): resource is Suspendable =>
  typeof (resource as Partial<Suspendable>).suspend === 'function' &&
  typeof (resource as Partial<Suspendable>).resume === 'function'
/**
 * Renderer bridge for a retained surface whose view left (KeepAlive, a covered page).
 * Pauses its live resources; one the application had already paused stays paused.
 */
export function suspendMotionSurface(surface: MotionSurface) {
  const binding = bindings.get(surface)
  if (!binding?.valid) return
  const paused = held.get(binding) ?? new Set<Suspendable>()
  held.set(binding, paused)
  for (const resource of binding.resources)
    if (suspendable(resource) && !resource.suspended) {
      resource.suspend()
      paused.add(resource)
    }
  for (const child of binding.children) suspendMotionSurface(child)
}
/** Resumes only what suspendMotionSurface paused, and only while it is still alive. */
export function resumeMotionSurface(surface: MotionSurface) {
  const binding = bindings.get(surface)
  if (!binding?.valid) return
  const paused = held.get(binding)
  held.delete(binding)
  for (const resource of paused ?? [])
    if (binding.resources.has(resource as never)) resource.resume()
  for (const child of binding.children) resumeMotionSurface(child)
}

/** Renderer-only binding. Replacement invalidates old handles before exposing the new surface. */
export function bindMotionSurface(
  surface: MotionSurface,
  adapter: MotionSurfaceAdapter,
  context: object = siblingContexts.get(surface) ?? {},
): () => void {
  if (!bindings.has(surface)) throw new TypeError('Use createMotionSurface() to declare a surface.')
  const invalidate = (binding: Binding) => {
    binding.valid = false
    const errors: unknown[] = []
    for (const cleanup of [...binding.cleanup].reverse()) {
      try {
        cleanup()
      } catch (error) {
        errors.push(error)
      }
    }
    binding.cleanup.clear()
    for (const playback of binding.active) {
      try {
        playback.stop()
      } catch (error) {
        errors.push(error)
      }
    }
    binding.active.clear()
    for (const resource of [...binding.resources].reverse()) {
      try {
        resource.dispose()
      } catch (error) {
        errors.push(error)
      }
    }
    binding.resources.clear()
    if (errors.length) throw motionCleanupError(errors, 'Motion cleanup failed.')
  }
  const previous = bindings.get(surface)
  if (previous) invalidate(previous)
  const binding: Binding = {
    adapter,
    active: new Set(),
    resources: new Set(),
    cleanup: new Set(),
    valid: true,
    context,
    children: new Set(),
  }
  bindings.set(surface, binding)
  try {
    // A setup can register a child while the surface is already available. That
    // child starts immediately; a live Set iteration would run it a second time.
    for (const setup of [...setups.get(surface)!]) {
      setup()
    }
  } catch (error) {
    invalidate(binding)
    throw error
  }
  return () => {
    if (!binding.valid) return
    invalidate(binding)
    if (bindings.get(surface) === binding) bindings.set(surface, undefined)
  }
}
