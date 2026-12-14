import type { WebReadableValue, WebMotionValue } from '@rafaelaugusto/jolt/web'
import {
  bind as bindValues,
  motionValue,
  playbackProgress,
  springValue,
} from '@rafaelaugusto/jolt/web/values'
import { boundPaint } from '../motion-surface.js'
import type { WebMotionFeature } from '../motion-features.js'

const paintKeys = new Set([
  'backgroundColor',
  'borderColor',
  'color',
  'borderRadius',
  'borderWidth',
])

/** Motion values, followers, mappings and bindings on a surface. */
export const coreValues: WebMotionFeature = {
  name: 'coreValues',
  surface: ({ runtime, target, owner, sources, interrupt }) => {
    const read = (source: object) => sources.get(source) ?? (source as WebReadableValue)
    return {
      motionValue: (initial) => motionValue(owner, initial),
      springValue(source, options) {
        // Keep the runtime's private value identity; it rejects values from other contexts.
        const spring = springValue(owner, read(source), options)
        const wrapper = {
          get: () => spring.get(),
          getVelocity: () => spring.getVelocity(),
          get moving() {
            return spring.moving
          },
          get paused() {
            return spring.paused
          },
          pause: () => spring.pause(),
          resume: () => spring.play(),
          stop: () => spring.stop(),
          jump: () => spring.jump(),
          dispose: () => spring.dispose(),
        }
        sources.set(wrapper, spring)
        return wrapper
      },
      map(source, input, output, options) {
        const value = read(source)
        return 'map' in owner
          ? owner.map(value, input, output, options)
          : value.to(input, output, options)
      },
      mapColor(source, input, output) {
        const value = read(source)
        return 'map' in owner ? owner.map(value, input, output) : value.to(input, output)
      },
      scalar(source, operation, operand, maximum) {
        const value = read(source)
        if (operation === 'clamp') return value.clamp(operand as number, maximum!)
        if (
          operation === 'abs' ||
          operation === 'sin' ||
          operation === 'cos' ||
          operation === 'velocity'
        )
          return value[operation]()
        const right = typeof operand === 'number' ? operand : read(operand!)
        return value[operation](right)
      },
      readVelocity: (source) => read(source).getVelocity(),
      animateValue: (value, frames, options) =>
        owner.animate(value as WebMotionValue, frames, options),
      stopValue: (value, options) => runtime.stop(value as WebMotionValue, options),
      bind(values) {
        interrupt(Object.keys(values))
        // Spring wrappers retain their public handle, rather than registering a second clock.
        const binding = bindValues(
          owner,
          target,
          Object.fromEntries(
            Object.entries(values).map(([key, value]) => [key, sources.get(value) ?? value]),
          ) as Parameters<typeof bindValues>[2],
        )
        let counts = boundPaint.get(target)
        if (!counts) boundPaint.set(target, (counts = new Map()))
        const keys = Object.keys(values).filter((key) => paintKeys.has(key))
        for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
        let disposed = false
        return {
          dispose() {
            if (disposed) return
            disposed = true
            try {
              binding.dispose()
            } finally {
              for (const key of keys) {
                const count = counts!.get(key)! - 1
                if (count) counts!.set(key, count)
                else counts!.delete(key)
              }
              if (!counts!.size) boundPaint.delete(target)
            }
          },
        }
      },
    }
  },
}

/** Progress reads the engine scheduler. Retain it for the original values feature. */
export const values: WebMotionFeature = {
  name: 'values',
  surface: (motion) => ({
    ...coreValues.surface!(motion),
    playbackProgress: (handle) =>
      playbackProgress(motion.owner, handle as Parameters<typeof playbackProgress>[1]),
  }),
}
