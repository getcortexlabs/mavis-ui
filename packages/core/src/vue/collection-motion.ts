import {
  defineComponent,
  h,
  markRaw,
  nextTick,
  onMounted,
  onScopeDispose,
  ref,
  watch,
  type Component,
  type PropType,
  type WatchSource,
} from '@vue/runtime-core'
import { createMotionSurface, type MotionPlayback, type MotionValues } from '../experimental.js'
import { componentMotion, momentMotion, momentStagger, type MomentMotion } from '../motion.js'
import { useComponentLayout } from './component-motion.js'
import { useChipMark } from './item-motion.js'
import { useMavisTheme } from './theme.js'

/** How a removed chip, row or tag leaves: it fades and shrinks while its neighbours close in. */
export const collectionExit = { opacity: 0, scale: 0.6 } as const

/**
 * A layout region for keyed direct children. A removal stays immediate in the tree; with `exit`,
 * Jolt plays a static copy of the departed child. Jolt cannot copy a child that holds a form
 * field, so such a list only closes the gap. New children are left to their own arrival.
 */
export function useCollectionLayout(
  source: WatchSource,
  enabled: () => boolean = () => true,
  exit = true,
) {
  const { theme } = useMavisTheme()
  const region = useComponentLayout(
    () => 0,
    false,
    () => false,
  )
  let active: MotionPlayback | undefined
  watch(
    source,
    () => {
      if (enabled() && region.available)
        active = region.animateLayout(() => {}, {
          transition: componentMotion(theme.value, 'layout'),
          size: false,
          enter: false,
          exit: exit ? collectionExit : false,
        })
    },
    { deep: true, flush: 'pre' },
  )
  onScopeDispose(() => active?.stop())
  return region
}

/** True once the owner has mounted: later children arrived through a change, not a first paint. */
export function useSettled() {
  const settled = ref(false)
  onMounted(() => {
    settled.value = true
  })
  return settled
}

/** Shared by every collection cell: one surface, an optional arrival and replayable moments. */
export function useCellMoment(
  appear: () => MomentMotion | false,
  index: () => number,
  signal: () => unknown,
  signalKind: () => MomentMotion,
) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let pending = appear()
  let active: MotionPlayback | undefined
  function play(kind: MomentMotion, delay = 0) {
    if (!surface.available) return
    const { keyframes, transition } = momentMotion(theme.value, kind)
    active = surface.animate(keyframes, { ...transition, ...(delay ? { delay } : {}) })
  }
  onScopeDispose(
    surface.use(() => {
      // An arrival plays once, not again when a native page reloads the view.
      if (pending) play(pending, momentStagger(theme.value, index(), 4))
      pending = false
      return () => active?.stop()
    }),
  )
  watch(
    signal,
    (value, previous) => {
      if (value !== previous) void nextTick(() => play(signalKind()))
    },
    { flush: 'post' },
  )
  return {
    surface,
    /** Ends an arrival at its resting pose, for a cell that just received focus. */
    settle() {
      pending = false
      active?.stop()
      if (surface.available) surface.set({ opacity: 1, scale: 1, x: 0, y: 0 })
    },
  }
}

/**
 * A wrapper around one chip, tag or option. It never owns the semantics inside it: focus, names
 * and selection stay on the child; the wrapper only arrives and answers a refusal.
 */
export function createMotionCell(ui: { Box: Component }) {
  return defineComponent({
    name: 'MavisMotionCell',
    props: {
      appear: { type: [String, Boolean] as PropType<MomentMotion | false>, default: false },
      index: { type: Number, default: 0 },
      signal: { type: [Number, String], default: 0 },
      signalKind: { type: String as PropType<MomentMotion>, default: 'shake' },
    },
    setup(props, { slots }) {
      const moment = useCellMoment(
        () => props.appear,
        () => props.index,
        () => props.signal,
        () => props.signalKind,
      )
      return () => h(ui.Box, { motionSurface: moment.surface }, slots)
    },
  })
}

/**
 * A sort arrow that flips with a spring between ascending and descending and pops in when a
 * column becomes the sort key. The button around it keeps the name and the sort state.
 */
export function createSortIcon(ui: { Icon: Component }) {
  return defineComponent({
    name: 'MavisSortIcon',
    props: {
      direction: { type: String as PropType<'ascending' | 'descending'>, default: undefined },
    },
    setup(props) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      let active: MotionPlayback | undefined
      const pose = (): MotionValues => ({
        rotate: props.direction === 'descending' ? 180 : 0,
        scale: 1,
      })
      onScopeDispose(
        surface.use((owner) => {
          owner.set(pose())
          return () => active?.stop()
        }),
      )
      watch(
        () => props.direction,
        (direction, previous) =>
          void nextTick(() => {
            if (!surface.available || props.direction !== direction) return
            const motion = theme.value.motion
            if (direction && previous) {
              active = surface.animate(pose(), {
                type: 'spring',
                duration: motion.releaseDuration,
                bounce: Math.min(0.45, motion.releaseBounce),
              })
              return
            }
            active?.stop()
            surface.set({ rotate: pose().rotate })
            active = surface.animate(
              { scale: [0.55, 1] },
              {
                type: 'spring',
                duration: motion.releaseDuration,
                bounce: Math.min(0.6, motion.releaseBounce * 1.3),
              },
            )
          }),
        { flush: 'post' },
      )
      return () =>
        h(ui.Icon, {
          name: props.direction ? 'arrow-up' : 'arrow-up-down',
          size: 18,
          motionSurface: surface,
          accessibilityHidden: true,
        })
    },
  })
}

/**
 * A decorative check for the chosen row. It pops in on selection and shrinks away on clearing;
 * its room is always reserved so a row never reflows. The row itself reports the selection.
 */
export function createSelectionMark(ui: { Icon: Component }) {
  return defineComponent({
    name: 'MavisSelectionMark',
    props: { selected: Boolean },
    setup(props) {
      const mark = useChipMark(
        () => props.selected,
        () => false,
      )
      return () =>
        h(ui.Icon, {
          name: 'check',
          size: 18,
          tone: 'primary',
          motionSurface: mark.surface,
          accessibilityHidden: true,
          style: {
            flexShrink: 0,
            visibility: props.selected || mark.leaving.value ? 'visible' : 'hidden',
          },
        })
    },
  })
}
