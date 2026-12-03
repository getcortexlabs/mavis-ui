import type { View } from '@nativescript/core'
import { animateLayout, motionScope, reducedMotion, onReducedMotion } from '@rafaelaugusto/jolt'
import { sharedLayout } from '@rafaelaugusto/jolt/shared-layout'
import {
  bindMotionRegion,
  mapMotionScene,
  type MotionRegion,
  type MotionRegionAdapter,
  type MotionSurfaceAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import { seekableTimeline } from '@rafaelaugusto/jolt'
import { nativeSceneInput } from './motion-surface.js'
import { nativeScrollElement } from './scroll-motion.js'
import { nativeCollectionMotion } from './collection-motion.js'
import { nativePlatformMotion } from './platform-motion.js'
import { handoffNativeFocus } from './focus-handoff.js'

const targets = new WeakMap<MotionSurfaceAdapter, View>()
const regions = new WeakMap<MotionRegionAdapter, View>()
export function nativeRegionTarget(adapter: MotionRegionAdapter) {
  const target = regions.get(adapter)
  if (!target?.isLoaded) throw new Error('Use a loaded native motion region.')
  return target
}
export function assertNativeRegion(adapter: MotionRegionAdapter, target: View) {
  const region = regions.get(adapter)
  if (!region || region === target || !inside(target, region))
    throw new TypeError('Use a separate enclosing native motion region.')
}
export function registerNativeSurface(adapter: MotionSurfaceAdapter, target: View) {
  targets.set(adapter, target)
}
export { resolve as nativeSurfaceTarget }
function resolve(adapter: MotionSurfaceAdapter) {
  const target = targets.get(adapter)
  if (!target?.isLoaded) throw new Error('Use a loaded native motion surface.')
  return target
}
function inside(view: View, container: View) {
  for (let current: View | undefined = view; current; current = current.parent as View | undefined)
    if (current === container) return true
  return false
}

export function attachNativeMotionRegion(reference: MotionRegion, target: View) {
  const resolveChild = (adapter: MotionSurfaceAdapter) => {
    const child = resolve(adapter)
    if (!inside(child, target) || child === target)
      throw new Error('Declare each surface inside this motion region.')
    return child
  }
  const scope = motionScope()
  const steps = (
    items: readonly (
      | import('@getcortexlabs/mavis-core/experimental').MotionStep<MotionSurfaceAdapter>
      | import('@getcortexlabs/mavis-core/experimental').MotionTimelineStep<MotionSurfaceAdapter>
    )[],
  ) =>
    items.map((step) =>
      typeof step === 'function' || 'run' in step
        ? step
        : ([resolveChild(step[0]), step[1], step[2]] as const),
    )
  const adapter: MotionRegionAdapter = {
    // Jolt captures before native unload, then waits for layout; rebuilt RC.15 classes own exits.
    animateLayout: (change, { transition, ...options }) =>
      animateLayout(target, change, { ...transition, ...options }),
    handoffFocus: (leaving, count) => handoffNativeFocus(target, leaving, count),
    ...nativePlatformMotion(target, resolveChild, scope),
    ...nativeCollectionMotion(target, resolveChild, scope),
    sequence: (items) =>
      scope.sequence(steps(items) as unknown as Parameters<typeof scope.sequence>[0]),
    seekableTimeline: (items, options) =>
      seekableTimeline(
        mapMotionScene(items, resolveChild, ({ owner, value }) => {
          resolveChild(owner)
          return nativeSceneInput(value)
        }),
        options,
      ),
    timeline: (items) =>
      scope.timeline(steps(items) as unknown as Parameters<typeof scope.timeline>[0]),
    states(targets, definitions, options) {
      const timing = (
        input: import('@getcortexlabs/mavis-core/experimental').MotionStateTransition | undefined,
      ) => {
        const { targets, ...transition } = input ?? {}
        return { ...transition, ...targets }
      }
      const control = scope.states(
        Object.fromEntries(
          Object.entries(targets).map(([name, surface]) => [
            name,
            surface && resolveChild(surface),
          ]),
        ),
        Object.fromEntries(
          Object.entries(definitions).map(([name, frames]) => [
            name,
            Object.fromEntries(
              Object.entries(frames).filter(
                (row): row is [string, NonNullable<(typeof row)[1]>] => row[1] !== undefined,
              ),
            ),
          ]),
        ),
        { transition: timing(options?.transition) },
      )
      return {
        get current() {
          return control.current
        },
        get settled() {
          return control.settled
        },
        get paused() {
          return control.paused
        },
        to: (name, transition) => control.to(name, timing(transition)),
        attach: (name, surface) => control.attach(name, surface && resolveChild(surface)),
        pause: () => control.pause(),
        play: () => control.play(),
        stop: () => control.stop(),
        dispose: () => control.dispose(),
      }
    },
    kind: 'native',
    viewportEnter(surfaces, options) {
      // Under reduced motion no entrance plays, as on the Web.
      let disabled = options.disabled ?? false
      const entrance = scope.viewportEnter(
        surfaces.map(resolveChild),
        options.frames ?? { opacity: [0, 1], y: [20, 0] },
        {
          transition: {
            ...(options.transition?.type === 'gravity'
              ? options.transition
              : { duration: 450, ...options.transition }),
            stagger: options.stagger ?? 70,
          },
          root: options.root && nativeScrollElement(options.root),
          once: options.once,
          amount: options.threshold,
          margin: options.margin,
          disabled: disabled || reducedMotion(),
        },
      )
      const sync = () => {
        if (!entrance.disposed) entrance.update({ disabled: disabled || reducedMotion() })
      }
      const offPreference = onReducedMotion(sync)
      return {
        execution: 'native-layout' as const,
        get pending() {
          return entrance.pending
        },
        get completed() {
          return entrance.completed
        },
        update(state) {
          disabled = state.disabled
          sync()
        },
        refresh: () => entrance.refresh(),
        dispose() {
          offPreference()
          scope.release(entrance)
        },
      }
    },
    sharedLayout(options) {
      const control = sharedLayout(target, options)
      return {
        get active() {
          return control.active
        },
        attach: (surface, identity) => control.attach(resolveChild(surface), identity),
        transition: (change, options) => control.transition(change, options),
        cancel: () => control.cancel(),
        dispose: () => control.dispose(),
      }
    },
  }
  regions.set(adapter, target)
  try {
    const release = bindMotionRegion(reference, adapter)
    return () => {
      try {
        release()
      } finally {
        regions.delete(adapter)
        scope.dispose()
      }
    }
  } catch (error) {
    regions.delete(adapter)
    scope.dispose()
    throw error
  }
}
