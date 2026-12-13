import { webScrollElement, webScrollGeometry } from './scroll-motion.js'
import { webSectionScroll } from './section-scroll.js'
import type {
  WebReadableValue,
  WebRuntime,
  WebMotionScope,
  WebMotionValue,
} from '@rafaelaugusto/jolt/web'
import { motionKeyframes, type MotionSurfaceAdapter } from '@getcortexlabs/mavis-core/experimental'
import { webRegion } from './motion-region.js'
import { webVisualEffects } from './visual-effects.js'
import { watchPointerAvailability } from './pointer-availability.js'
import { explainSurfaceConflicts } from './surface-diagnostics.js'
import { replaySensor } from '@rafaelaugusto/jolt/web/testing'
import { relateWebGestures as relateGestures } from './gesture-relate.js'
import { drag as webDrag, pointerFollow } from '@rafaelaugusto/jolt/web/gestures'
import { haptic } from '@rafaelaugusto/jolt/web/haptics'
import { decay } from '@rafaelaugusto/jolt/web/physics'
import { scrollLinked } from '@rafaelaugusto/jolt/web/scroll'
import { sensor as webSensor } from '@rafaelaugusto/jolt/web/sensors'
import {
  bind,
  motionValue as webMotionValue,
  playbackProgress as webPlaybackProgress,
  springValue,
} from '@rafaelaugusto/jolt/web/values'

const boundPaint = new WeakMap<HTMLElement, Map<string, number>>()
const paintKeys = new Set([
  'backgroundColor',
  'borderColor',
  'color',
  'borderRadius',
  'borderWidth',
])
// The shadow the component declared when application motion took it, and the last one rendered.
const movedShadow = new WeakMap<HTMLElement, string | undefined>()
const declaredShadow = new WeakMap<HTMLElement, string | undefined>()
/**
 * Vue may rerender slots while an application value owns paint on this element. A shadow the
 * application animated stays until the component declares a different one: then the theme wins.
 */
export function preserveBoundPaint(target: HTMLElement | undefined, shadow?: string) {
  if (!target) return {}
  const paint: Record<string, string> = Object.fromEntries(
    [...(boundPaint.get(target)?.keys() ?? [])].map((key) => [
      key,
      target.style[key as 'backgroundColor'],
    ]),
  )
  if (movedShadow.has(target)) {
    const current = target.style.boxShadow
    if (movedShadow.get(target) !== shadow) movedShadow.delete(target)
    else if (current && current !== shadow) paint.boxShadow = current
  }
  declaredShadow.set(target, shadow)
  return paint
}
const takeShadow = (target: HTMLElement, values: object) => {
  if (!movedShadow.has(target) && Object.keys(values).some((key) => key.startsWith('shadow')))
    movedShadow.set(target, declaredShadow.get(target))
}

const targets = new WeakMap<MotionSurfaceAdapter, { runtime: WebRuntime; target: HTMLElement }>()
export function webSurfaceTarget(adapter: MotionSurfaceAdapter) {
  const target = targets.get(adapter)
  if (!target) throw new TypeError('Use a Web motion surface.')
  return target
}

/** Application motion uses the same Jolt context as this component's press layer. */
export function webMotionSurface(
  runtime: WebRuntime,
  target: HTMLElement,
  enabled: () => boolean,
  owner: WebRuntime | WebMotionScope = runtime,
  sources = new WeakMap<object, WebReadableValue>(),
  refreshes = new Map<object, () => void>(),
  plainText: () => boolean = () => false,
  sections = new Set<ReturnType<typeof webSectionScroll>>(),
) {
  const interrupt = (properties: readonly string[]) => {
    for (const section of sections) section.interrupt(properties)
  }
  const adapter: MotionSurfaceAdapter = {
    ...webVisualEffects(owner, target, sources, plainText),
    haptic(style) {
      return haptic(runtime, style)
    },
    sensor(kind, options) {
      const sensor = webSensor(owner, kind, options)
      const wrap = (value: WebReadableValue) => {
        const borrowed = { get: () => value.get(), dispose() {} }
        sources.set(borrowed, value)
        return borrowed
      }
      return {
        kind,
        x: wrap(sensor.x),
        y: wrap(sensor.y),
        z: wrap(sensor.z),
        quaternion:
          sensor.kind === 'rotation'
            ? {
                x: wrap(sensor.quaternion.x),
                y: wrap(sensor.quaternion.y),
                z: wrap(sensor.quaternion.z),
                w: wrap(sensor.quaternion.w),
              }
            : undefined,
        get status() {
          return sensor.status
        },
        get available() {
          return sensor.available
        },
        get paused() {
          return sensor.paused
        },
        pause: () => sensor.pause(),
        resume: () => sensor.play(),
        recenter: () => {
          if (sensor.kind === 'rotation') sensor.recenter()
        },
        requestPermission: () => sensor.requestPermission(),
        snapshot: () => {
          const { sampleSource, unit: _unit, ...snapshot } = sensor.snapshot()
          return {
            ...snapshot,
            sampleSource: sampleSource === 'device-event' ? ('device' as const) : sampleSource,
          }
        },
        replay: (samples, options) => replaySensor(sensor, samples, options),
        dispose: () => sensor.dispose(),
      }
    },
    use(setup) {
      const scope = runtime.scope()
      try {
        scope.use((child) =>
          setup(
            webMotionSurface(
              runtime,
              target,
              enabled,
              child,
              sources,
              refreshes,
              plainText,
              sections,
            ).adapter,
          ),
        )
      } catch (error) {
        scope.dispose()
        throw error
      }
      return () => scope.dispose()
    },
    pointerFollow(region, options) {
      const input = webRegion(region)
      if (input.runtime !== runtime || input.target === target || !input.target.contains(target))
        throw new TypeError('Use a separate enclosing motion region for pointer input.')
      const { onAvailabilityChange, ...inputOptions } = options
      const pointer = pointerFollow(owner, input.target, {
        ...inputOptions,
        disabled: options.disabled || !enabled(),
      })
      let disabled = options.disabled ?? false
      const unwatch = watchPointerAvailability(pointer, input.target, runtime, onAvailabilityChange)
      const refresh = () => {
        pointer.update({ disabled: disabled || !enabled() })
        unwatch.notify()
      }
      refreshes.set(pointer, refresh)
      // The pointer owns its values; wrappers are borrowed by Mavis bindings.
      const wrap = (value: WebReadableValue) => {
        const borrowed = { get: () => value.get(), dispose() {} }
        sources.set(borrowed, value)
        return borrowed
      }
      return {
        x: wrap(pointer.x),
        y: wrap(pointer.y),
        presence: wrap(pointer.presence),
        get execution() {
          return pointer.available ? ('hover' as const) : ('static' as const)
        },
        get available() {
          return pointer.available
        },
        get active() {
          return pointer.active
        },
        update(state) {
          disabled = state.disabled
          refresh()
        },
        refresh: () => {
          pointer.refresh()
          unwatch.notify()
        },
        dispose() {
          refreshes.delete(pointer)
          try {
            unwatch()
          } finally {
            pointer.dispose()
          }
        },
      }
    },
    refresh: () => runtime.refresh(target),
    scrollSection(source, section, frames, options) {
      interrupt(Object.keys(frames))
      const link = webSectionScroll(
        owner,
        webScrollElement(source),
        webRegion(section).target,
        target,
        frames,
        options,
        webScrollGeometry(source).anchor,
      )
      sections.add(link)
      return {
        get execution() {
          return link.execution
        },
        refresh: () => link.refresh(),
        dispose() {
          sections.delete(link)
          link.dispose()
        },
      }
    },
    scrollLinked(source, frames, options) {
      interrupt(Object.keys(frames))
      return scrollLinked(owner, webScrollElement(source), target, frames, options)
    },
    map(source, input, output, options) {
      const value = sources.get(source) ?? (source as WebReadableValue)
      return 'map' in owner
        ? owner.map(value, input, output, options)
        : value.to(input, output, options)
    },
    mapColor(source, input, output) {
      const value = sources.get(source) ?? (source as WebReadableValue)
      return 'map' in owner ? owner.map(value, input, output) : value.to(input, output)
    },
    scalar(source, operation, operand, maximum) {
      const value = sources.get(source) ?? (source as WebReadableValue)
      if (operation === 'clamp') return value.clamp(operand as number, maximum!)
      if (
        operation === 'abs' ||
        operation === 'sin' ||
        operation === 'cos' ||
        operation === 'velocity'
      )
        return value[operation]()
      const right =
        typeof operand === 'number'
          ? operand
          : (sources.get(operand!) ?? (operand as WebReadableValue))
      return value[operation](right)
    },
    readVelocity: (source) => (sources.get(source) ?? (source as WebReadableValue)).getVelocity(),
    springValue(source, options) {
      // Keep the runtime's private value identity; it rejects values from other contexts.
      const spring = springValue(
        owner,
        sources.get(source) ?? (source as WebReadableValue),
        options,
      )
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

    animateValue: (value, frames, options) =>
      owner.animate(value as WebMotionValue, frames, options),
    stopValue: (value, options) => runtime.stop(value as WebMotionValue, options),
    playbackProgress: (handle) =>
      webPlaybackProgress(owner, handle as Parameters<typeof webPlaybackProgress>[1]),
    decay(velocity, options) {
      interrupt(Object.keys(velocity))
      return decay(owner, target, velocity, options)
    },
    animate(values, options) {
      interrupt(Object.keys(values))
      const playback = owner.animate(target, motionKeyframes(values), options)
      takeShadow(target, values)
      return playback
    },
    set(values) {
      interrupt(Object.keys(values))
      const playback = owner.set(target, values)
      takeShadow(target, values)
      return playback
    },
    motionValue: (initial) => webMotionValue(owner, initial),
    bind(values) {
      interrupt(Object.keys(values))
      // Spring wrappers retain their public handle, rather than registering a second clock.
      const binding = bind(
        owner,
        target,
        Object.fromEntries(
          Object.entries(values).map(([key, value]) => [key, sources.get(value) ?? value]),
        ) as Parameters<typeof bind>[2],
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
    drag(options) {
      // An interactive Card owns input through its surface button. Jolt must treat that
      // button as the handle, while translation still belongs to the surrounding card.
      // Only a direct child qualifies: nested controls keep their own pointer input.
      const handle = target.querySelector<HTMLElement>(':scope > .m-card-action') ?? undefined
      const { fromPress, ...dragOptions } = options
      const drag = webDrag(owner, target, {
        ...dragOptions,
        handle,
        dragFromPress: fromPress,
        disabled: !enabled(),
        onMove: options.onMove
          ? (event) =>
              options.onMove!({
                x: event.x,
                y: event.y,
                velocityX: event.velocity.x,
                velocityY: event.velocity.y,
              })
          : undefined,
        onRelease: options.onRelease
          ? (event) =>
              options.onRelease!({
                x: event.x,
                y: event.y,
                velocityX: event.velocity.x,
                velocityY: event.velocity.y,
              })
          : undefined,
      })
      let paused = false
      const refresh = () => {
        const disabled = paused || !enabled()
        drag.update({ disabled })
        if (disabled) drag.animation?.stop()
      }
      refreshes.set(drag, refresh)
      return {
        gesture: drag,
        relate: relateGestures,
        get dragging() {
          return drag.dragging
        },
        pause() {
          paused = true
          refresh()
        },
        resume() {
          paused = false
          refresh()
        },
        cancel() {
          drag.cancel()
          drag.animation?.stop()
        },
        dispose() {
          refreshes.delete(drag)
          drag.dispose()
        },
      }
    },
  }
  explainSurfaceConflicts(adapter, [
    'animate',
    'set',
    'bind',
    'decay',
    'drag',
    'refresh',
    'scrollLinked',
    'scrollSection',
  ])
  targets.set(adapter, { runtime, target })
  return {
    adapter,
    refresh: () => {
      for (const refresh of refreshes.values()) refresh()
    },
  }
}
