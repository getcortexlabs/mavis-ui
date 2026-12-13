import { mapMotionScene, type MotionRegionAdapter } from '@getcortexlabs/mavis-core/experimental'
import { collectors, regions, webSurfaceTarget } from './motion-registry.js'
import { webScrollElement } from './scroll-motion.js'
import { sequence, type WebRuntime } from '@rafaelaugusto/jolt/web'
import { seekableTimeline, timeline } from '@rafaelaugusto/jolt/web/timeline'
import { webCollectionMotion } from './collection-motion.js'
import { webPlatformMotion } from './platform-motion.js'
import { diagnostics } from '@rafaelaugusto/jolt/web/diagnostics'
import { animateLayout as webAnimateLayout } from '@rafaelaugusto/jolt/web/layout'
import { viewportEnter } from '@rafaelaugusto/jolt/web/scroll'
import { sharedLayout } from '@rafaelaugusto/jolt/web/shared-layout'
import { motionStates } from '@rafaelaugusto/jolt/web/states'

const focusable =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
/** Before a render removes the children at `leaving`, the nearest child that stays takes focus. */
function handoffFocus(target: HTMLElement, leaving: readonly number[], count: number) {
  const active = target.ownerDocument.activeElement
  if (!active || active === target || !target.contains(active)) return
  const children = [...target.children]
  if (children.length !== count) return
  const index = children.findIndex((child) => child.contains(active))
  if (!leaving.includes(index)) return
  for (let distance = 1; distance < count; distance++)
    for (const at of [index + distance, index - distance]) {
      if (at < 0 || at >= count || leaving.includes(at)) continue
      const child = children[at]!
      const next = child.matches(focusable) ? child : child.querySelector(focusable)
      if (next instanceof HTMLElement && !next.closest('[inert]')) {
        next.focus({ preventScroll: true })
        if (next.ownerDocument.activeElement === next) return
      }
    }
}
/** Loaded with the first declared motion region; see lazy-motion.ts. */
export function regionAdapter(runtime: WebRuntime, target: HTMLElement): MotionRegionAdapter {
  const resolve = (surface: Parameters<typeof webSurfaceTarget>[0]) => {
    const value = webSurfaceTarget(surface)
    if (value.runtime !== runtime || !target.contains(value.target))
      throw new TypeError('Declare each surface inside this motion region.')
    return value.target
  }
  const steps = (
    items: readonly (
      | import('@getcortexlabs/mavis-core/experimental').MotionStep<
          import('@getcortexlabs/mavis-core/experimental').MotionSurfaceAdapter
        >
      | import('@getcortexlabs/mavis-core/experimental').MotionTimelineStep<
          import('@getcortexlabs/mavis-core/experimental').MotionSurfaceAdapter
        >
    )[],
  ) =>
    items.map((step) =>
      typeof step === 'function' || 'run' in step
        ? step
        : ([resolve(step[0]), step[1], step[2]] as const),
    )
  const adapter: MotionRegionAdapter = {
    // Jolt owns the Vue flush boundary and bounded leaving copies, including interruption.
    animateLayout: (change, { transition, ...options }) =>
      webAnimateLayout(runtime, target, change, { ...transition, ...options }),
    handoffFocus: (leaving, count) => handoffFocus(target, leaving, count),
    ...webPlatformMotion(runtime, target, resolve),
    ...webCollectionMotion(runtime, target, resolve),
    sequence: (items) =>
      sequence(runtime, steps(items) as unknown as Parameters<typeof sequence>[1]),
    seekableTimeline: (items, options) =>
      seekableTimeline(
        runtime,
        mapMotionScene(items, resolve, ({ owner, value }) => {
          resolve(owner)
          return value as import('@rafaelaugusto/jolt/web').WebMotionValue
        }),
        options,
      ),
    timeline: (items) =>
      timeline(runtime, steps(items) as unknown as Parameters<typeof timeline>[1]),
    states(targets, definitions, options) {
      const timing = (
        input: import('@getcortexlabs/mavis-core/experimental').MotionStateTransition | undefined,
      ) => {
        const { targets, ...transition } = input ?? {}
        return { ...transition, ...targets }
      }
      const control = motionStates(
        runtime,
        Object.fromEntries(
          Object.entries(targets).map(([name, surface]) => [name, surface && resolve(surface)]),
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
        attach: (name, surface) => control.attach(name, surface && resolve(surface)),
        pause: () => control.pause(),
        play: () => control.play(),
        stop: () => control.stop(),
        dispose: () => control.dispose(),
      }
    },
    kind: 'web',
    viewportEnter(surfaces, options) {
      const control = viewportEnter(runtime, surfaces.map(resolve), {
        keyframes: options.frames ?? { opacity: [0, 1], y: [20, 0] },
        transition: {
          ...(options.transition?.type === 'gravity'
            ? options.transition
            : { duration: 450, ...options.transition }),
          stagger: options.stagger ?? 70,
        },
        root: options.root && webScrollElement(options.root),
        rootMargin: `${options.margin ?? 0}px`,
        threshold: options.threshold,
        once: options.once,
        disabled: options.disabled,
      })
      return {
        execution: target.ownerDocument.defaultView!.IntersectionObserver
          ? 'intersection-observer'
          : 'static',
        get pending() {
          return control.pending
        },
        get completed() {
          return control.completed
        },
        update: (state) => control.update(state),
        refresh: () => control.refresh(),
        dispose: () => control.dispose(),
      }
    },
    sharedLayout(options) {
      const control = sharedLayout(runtime, target, options)
      return {
        get active() {
          return control.active
        },
        attach: (surface, identity) => control.attach(resolve(surface), identity),
        transition: (change, options) => control.transition(change, options),
        cancel: () => control.cancel(),
        dispose: () => control.dispose(),
      }
    },
    diagnostics(options) {
      const control = diagnostics(runtime, options)
      const releasing = new Set<() => void>()
      collectors.set(runtime, { control, releasing })
      return {
        snapshot: () => ({
          ...control.snapshot(),
          identity: options.identity,
          execution: 'jolt-web' as const,
        }),
        clear: () => control.clear(),
        dispose() {
          try {
            for (const release of releasing) release()
          } finally {
            releasing.clear()
            if (collectors.get(runtime)?.control === control) collectors.delete(runtime)
            control.dispose()
          }
        },
      }
    },
  }
  regions.set(adapter, { target, runtime })
  return adapter
}
