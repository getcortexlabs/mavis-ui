import type { WebReadableValue } from '@rafaelaugusto/jolt/web'
import { drag as webDrag, pointerFollow } from '@rafaelaugusto/jolt/web/gestures'
import { haptic } from '@rafaelaugusto/jolt/web/haptics'
import { decay as webDecay } from '@rafaelaugusto/jolt/web/physics'
import { sensor } from '@rafaelaugusto/jolt/web/sensors'
import { replaySensor } from '@rafaelaugusto/jolt/web/testing'
import { webRegion } from '../motion-region.js'
import { dragSurface } from './drag-surface.js'
import { watchPointerAvailability } from '../pointer-availability.js'
import type { WebMotionFeature, WebSurfaceMotion } from '../motion-features.js'
import { values } from './values.js'

/** Input values are borrowed: the pointer or sensor owns them, Mavis bindings read them. */
const borrow =
  ({ sources }: WebSurfaceMotion) =>
  (value: WebReadableValue) => {
    const borrowed = { get: () => value.get(), dispose() {} }
    sources.set(borrowed, value)
    return borrowed
  }

/** One-axis or free drag of a surface, with its card button as the handle. */
export const drag: WebMotionFeature = {
  name: 'drag',
  requires: [values],
  surface: /* @__PURE__ */ dragSurface(webDrag),
}

/** Pointer position over an enclosing region, as values a surface binds. */
export const pointer: WebMotionFeature = {
  name: 'pointer',
  requires: [values],
  surface: (motion) => ({
    pointerFollow(region, options) {
      const { runtime, target, owner, enabled, refreshes } = motion
      const input = webRegion(region)
      if (input.runtime !== runtime || input.target === target || !input.target.contains(target))
        throw new TypeError('Use a separate enclosing motion region for pointer input.')
      const { onAvailabilityChange, ...inputOptions } = options
      const follow = pointerFollow(owner, input.target, {
        ...inputOptions,
        disabled: options.disabled || !enabled(),
      })
      let disabled = options.disabled ?? false
      const unwatch = watchPointerAvailability(follow, input.target, runtime, onAvailabilityChange)
      const refresh = () => {
        follow.update({ disabled: disabled || !enabled() })
        unwatch.notify()
      }
      refreshes.set(follow, refresh)
      const wrap = borrow(motion)
      return {
        x: wrap(follow.x),
        y: wrap(follow.y),
        presence: wrap(follow.presence),
        get execution() {
          return follow.available ? ('hover' as const) : ('static' as const)
        },
        get available() {
          return follow.available
        },
        get active() {
          return follow.active
        },
        update(state) {
          disabled = state.disabled
          refresh()
        },
        refresh: () => {
          follow.refresh()
          unwatch.notify()
        },
        dispose() {
          refreshes.delete(follow)
          try {
            unwatch()
          } finally {
            follow.dispose()
          }
        },
      }
    },
  }),
}

/** Momentum after a release, from the velocity the gesture reported. */
export const decay: WebMotionFeature = {
  name: 'decay',
  surface: ({ target, owner, interrupt }) => ({
    decay(velocity, options) {
      interrupt(Object.keys(velocity))
      return webDecay(owner, target, velocity, options)
    },
  }),
}

/** Device orientation and motion as values, with recorded replays. */
export const sensors: WebMotionFeature = {
  name: 'sensors',
  requires: [values],
  surface: (motion) => ({
    sensor(kind, options) {
      const input = sensor(motion.owner, kind, options)
      const wrap = borrow(motion)
      return {
        kind,
        x: wrap(input.x),
        y: wrap(input.y),
        z: wrap(input.z),
        quaternion:
          input.kind === 'rotation'
            ? {
                x: wrap(input.quaternion.x),
                y: wrap(input.quaternion.y),
                z: wrap(input.quaternion.z),
                w: wrap(input.quaternion.w),
              }
            : undefined,
        get status() {
          return input.status
        },
        get available() {
          return input.available
        },
        get paused() {
          return input.paused
        },
        pause: () => input.pause(),
        resume: () => input.play(),
        recenter: () => {
          if (input.kind === 'rotation') input.recenter()
        },
        requestPermission: () => input.requestPermission(),
        snapshot: () => {
          const { sampleSource, unit: _unit, ...snapshot } = input.snapshot()
          return {
            ...snapshot,
            sampleSource: sampleSource === 'device-event' ? ('device' as const) : sampleSource,
          }
        },
        replay: (samples, options) => replaySensor(input, samples, options),
        dispose: () => input.dispose(),
      }
    },
  }),
}

/** A vibration request from an application action. */
export const haptics: WebMotionFeature = {
  name: 'haptics',
  surface: ({ runtime }) => ({
    haptic: (style) => haptic(runtime, style),
  }),
}
