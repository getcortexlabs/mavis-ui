import { markRaw, nextTick, onScopeDispose, watch, type WatchSource } from '@vue/runtime-core'
import {
  createMotionRegion,
  createMotionSurface,
  type MotionValues,
  type MotionLayoutOptions,
  type MotionPlayback,
  type MotionSharedLayout,
  type MotionRegion,
} from '../experimental.js'
import {
  componentMotion,
  momentMotion,
  momentStagger,
  type ComponentMotion,
  type MomentMotion,
} from '../motion.js'
import { useMavisTheme } from './theme.js'

const componentRegions = new WeakSet<MotionRegion>()
/** @internal A built-in region that borrows the surrounding motion context and its settings. */
export function createComponentRegion() {
  const region = markRaw(createMotionRegion())
  componentRegions.add(region)
  return region
}

/** @internal Built-in layout must not isolate application-owned descendant surfaces. */
export function isComponentMotionRegion(region: MotionRegion) {
  return componentRegions.has(region)
}

/** A private decorative surface. Initial state is immediate; subsequent states are continuous. */
export function useComponentState(read: () => MotionValues, kind: ComponentMotion = 'selection') {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  onScopeDispose(
    surface.use((owner) => {
      owner.set(read())
    }),
  )
  watch(
    read,
    (values) => {
      if (surface.available) surface.animate(values, componentMotion(theme.value, kind))
    },
    { deep: true, flush: 'post' },
  )
  return surface
}

/** Vue pre-watch captures old layout; Jolt waits for renderer layout after the patch. */
export function useComponentLayout(source: WatchSource, enter = true, enabled = () => true) {
  const { theme } = useMavisTheme()
  const region = createComponentRegion()
  let active: MotionPlayback | undefined
  watch(
    source,
    () => {
      if (enabled() && region.available) {
        active = region.animateLayout(() => {}, {
          transition: componentMotion(theme.value, 'layout'),
          size: false,
          enter,
        })
      }
    },
    { deep: true, flush: 'pre' },
  )
  onScopeDispose(() => active?.stop())
  return region
}

/**
 * As `useComponentLayout`, with the caller's own entry and exit: removed direct children can
 * leave as static copies while their neighbours close in.
 */
export function useComponentLayoutWith(
  source: WatchSource,
  options: { enter?: boolean; exit?: MotionLayoutOptions['exit'] },
  enabled = () => true,
) {
  const { theme } = useMavisTheme()
  const region = createComponentRegion()
  let active: MotionPlayback | undefined
  watch(
    source,
    () => {
      if (enabled() && region.available) {
        active = region.animateLayout(() => {}, {
          transition: componentMotion(theme.value, 'layout'),
          size: false,
          enter: options.enter ?? false,
          ...(options.exit ? { exit: options.exit } : {}),
        })
      }
    },
    { deep: true, flush: 'pre' },
  )
  onScopeDispose(() => active?.stop())
  return region
}

/** One identity follows the active destination without moving focus or the destination itself. */
export function useComponentSelection(source: WatchSource) {
  const { theme } = useMavisTheme()
  const region = createComponentRegion()
  const marker = markRaw(createMotionSurface())
  let layout: MotionSharedLayout | undefined
  onScopeDispose(
    region.onAvailable(() => {
      const owned = region.sharedLayout({ transition: componentMotion(theme.value, 'selection') })
      layout = owned
      const detach = owned.attach(marker, 'selection')
      return () => {
        detach()
        owned.dispose()
        if (layout === owned) layout = undefined
      }
    }),
  )
  watch(
    source,
    () => {
      layout?.transition(() => {}, componentMotion(theme.value, 'selection'))
    },
    { flush: 'pre' },
  )
  return { region, marker }
}

/** Short content feedback; editable values must never use this presentation recipe. */
export function useComponentContent(source?: WatchSource, appear = true) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  const play = () => {
    if (surface.available)
      surface.animate({ opacity: [0.65, 1], y: [3, 0] }, componentMotion(theme.value, 'overlay'))
  }
  onScopeDispose(
    surface.use(() => {
      if (appear) play()
    }),
  )
  // After the whole flush: content that leaves the DOM releases its surface first, so a
  // message removed while its text changes is never animated detached.
  if (source) watch(source, () => void nextTick(play), { flush: 'post' })
  return surface
}

export interface ComponentMomentOptions {
  /** Played once per mount/load; `index` staggers siblings that arrive together. */
  appear?: MomentMotion | false
  index?: () => number
  haptic?: 'light' | 'medium' | 'heavy'
}

/**
 * A private decorative surface for one expressive moment per change: a pop for a confirmation,
 * a shake for a refusal. `pick` decides per change and may decline. Never use it on a surface
 * that carries an editable value or receives focus mid-flight.
 */
export function useComponentMoment<T>(
  source?: WatchSource<T>,
  pick:
    | MomentMotion
    | ((value: T, previous: T | undefined) => MomentMotion | false | undefined) = 'bump',
  options: ComponentMomentOptions = {},
) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let active: MotionPlayback | undefined
  function play(kind: MomentMotion, delay = 0) {
    if (!surface.available) return
    const { keyframes, transition } = momentMotion(theme.value, kind)
    active = surface.animate(keyframes, {
      ...transition,
      ...(delay ? { delay } : {}),
      ...(options.haptic ? { haptic: options.haptic } : {}),
    })
  }
  onScopeDispose(
    surface.use(() => {
      if (options.appear) play(options.appear, momentStagger(theme.value, options.index?.() ?? 0))
      return () => active?.stop()
    }),
  )
  if (source)
    watch(
      source,
      (value, previous) => {
        const kind = typeof pick === 'function' ? pick(value, previous) : pick
        // After the whole flush, as for content: a surface leaving the tree is released first.
        if (kind) void nextTick(() => play(kind))
      },
      { flush: 'post' },
    )
  return { surface, play }
}
