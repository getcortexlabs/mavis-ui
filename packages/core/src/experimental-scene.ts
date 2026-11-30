import {
  motionSurfaceAdapter,
  motionSceneInput,
  onMotionResourceDispose,
  type MotionPlanarValues,
  type MotionSurface,
  type MotionSurfaceAdapter,
  type MotionValue,
  type MotionValueAdapter,
} from './experimental.js'
import { controlledMotionPlayback } from './experimental-playback.js'
import { regionState, type MotionRegion } from './experimental-regions.js'

type SceneTiming = {
  at?: number
  transition?: { duration?: number; ease?: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' }
}
export type MotionSceneStep<T = MotionSurface, V = MotionValue> =
  | (SceneTiming & {
      target: T
      keyframes: Partial<Record<keyof MotionPlanarValues, readonly number[]>>
    })
  | (SceneTiming & { value: V; keyframes: readonly number[] })
  | { at?: number; steps: readonly MotionSceneStep<T, V>[] }

export type MotionSceneInput = { owner: MotionSurfaceAdapter; value: MotionValueAdapter }

/** Translate declared identities without scheduling, measuring or evaluating scene tracks. */
export function mapMotionScene<T, V, S, N>(
  steps: readonly MotionSceneStep<T, V>[],
  target: (target: T) => S,
  value: (value: V) => N,
): MotionSceneStep<S, N>[] {
  const visit = (
    group: readonly MotionSceneStep<T, V>[],
    depth: number,
  ): MotionSceneStep<S, N>[] => {
    if (!Array.isArray(group) || depth > 16)
      throw new TypeError('A motion scene accepts at most 16 nested groups.')
    return group.map((step: MotionSceneStep<T, V>) => {
      if (!step || typeof step !== 'object' || Array.isArray(step))
        throw new TypeError('Use declarative motion scene tracks.')
      if ('steps' in step) return { ...step, steps: visit(step.steps, depth + 1) }
      if ('target' in step) return { ...step, target: target(step.target) }
      if ('value' in step) return { ...step, value: value(step.value) }
      throw new TypeError('A scene track needs a surface or a writable motion value.')
    })
  }
  return visit(steps, 0)
}

export function createMotionScene(
  region: MotionRegion,
  tracks: readonly MotionSceneStep[],
  options: { paused?: boolean },
) {
  const state = regionState(region)
  if (!state.adapter.seekableTimeline) throw new Error('Seekable scenes are unavailable.')
  const surfaces = new Set<MotionSurface>()
  const values = new Set<MotionValue>()
  const mapped = mapMotionScene(
    tracks,
    (surface) => {
      surfaces.add(surface)
      return motionSurfaceAdapter(surface)
    },
    (value) => {
      values.add(value)
      return motionSceneInput(value)
    },
  )
  const raw = state.adapter.seekableTimeline(mapped, options)
  const releases: (() => void)[] = []
  let active = true
  const release = () => {
    if (!active) return
    active = false
    state.resources.delete(resource)
    for (const remove of releases) remove()
  }
  const resource = {
    dispose() {
      if (active) {
        release()
        raw.stop()
      }
    },
  }
  state.resources.add(resource)
  try {
    for (const surface of surfaces) releases.push(surface.onAvailable(() => resource.dispose))
    for (const value of values) releases.push(onMotionResourceDispose(value, resource.dispose))
  } catch (error) {
    resource.dispose()
    throw error
  }
  void raw.finished.then(release, release)
  return controlledMotionPlayback(raw, () => active && state.valid)
}
