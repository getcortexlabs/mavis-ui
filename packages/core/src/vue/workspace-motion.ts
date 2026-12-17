import {
  defineComponent,
  h,
  markRaw,
  nextTick,
  onScopeDispose,
  ref,
  watch,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import {
  createMotionSurface,
  type MotionFrames,
  type MotionOptions,
  type MotionPlayback,
} from '../experimental.js'
import { componentMotion, momentMotion, momentStagger, type MomentMotion } from '../motion.js'
import type { MavisTheme } from '../theme/types.js'
import { useMavisTheme } from './theme.js'

/** A small swing for a bell or a tab that wants attention. A calm theme swings less. */
export function ringMotion(theme: Readonly<MavisTheme>): {
  keyframes: MotionFrames
  transition: MotionOptions
} {
  const motion = theme.motion
  const swing = Math.max(6, Math.min(16, 6 + motion.releaseBounce * 30))
  return {
    keyframes: { rotate: [0, -swing, swing * 0.85, -swing * 0.55, swing * 0.3, 0] },
    transition: { type: 'tween', duration: motion.enterDuration * 5, ease: 'easeOut' },
  }
}

/** Where an arriving cell comes from, relative to its resting place. */
export type ArrivalFrom = 'above' | 'below' | 'start' | 'end'
export function arrivalFrames(
  theme: Readonly<MavisTheme>,
  from: ArrivalFrom,
  distance = 1.5,
): MotionFrames {
  const travel = theme.motion.enterOffset * distance
  const axis = from === 'above' || from === 'below' ? 'y' : 'x'
  const sign = from === 'above' || from === 'start' ? -1 : 1
  return { opacity: [0, 1], [axis]: [sign * travel, 0], scale: [0.96, 1] } as MotionFrames
}

/**
 * A cell of a workspace collection: an inbox card, a tile, an event. The outer box belongs to
 * the owner's layout region; the inner one plays the cell's own arrival and moments, so the
 * two never write the same transform. Semantics stay on the content.
 */
export function createWorkspaceCell(ui: { Box: Component }, platform: 'web' | 'native') {
  return defineComponent({
    name: 'MavisWorkspaceCell',
    inheritAttrs: false,
    props: {
      appear: Boolean,
      index: { type: Number, default: 0 },
      from: { type: String as PropType<ArrivalFrom>, default: 'below' },
      /** Plays this moment on mount instead of the travelling arrival. */
      moment: { type: String as PropType<MomentMotion>, default: undefined },
      /** A change of this value plays a short bump; a refusal uses `refused`. */
      signal: { type: [Number, String], default: 0 },
      refused: { type: Number, default: 0 },
      /** Raised while the person holds the cell, as a dragged event. */
      lifted: Boolean,
      fill: Boolean,
    },
    setup(props, { attrs, slots }) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      let pending = props.appear
      let active: MotionPlayback | undefined
      function play(frames: MotionFrames, options: MotionOptions) {
        if (surface.available) active = surface.animate(frames, options)
      }
      // The event contains the drag handles. Its Web ancestors must preserve
      // viewport distances even while the event lifts or moves into view.
      const draggable = platform === 'web' && props.fill
      const lift = (held: boolean) =>
        draggable
          ? { y: held ? -2 : 0 }
          : { scale: held ? 1 + (1 - theme.value.motion.pressScale) * 0.75 : 1 }
      onScopeDispose(
        surface.use((owner) => {
          if (props.lifted && !pending) owner.set(lift(true))
          if (pending) {
            const delay = momentStagger(theme.value, props.index, 8)
            const { keyframes, transition } = momentMotion(theme.value, props.moment ?? 'arrive')
            const frames = props.moment ? keyframes : arrivalFrames(theme.value, props.from)
            const { scale, ...translation } = frames
            play(draggable && scale ? translation : frames, {
              ...transition,
              ...(delay ? { delay } : {}),
            })
          }
          pending = false
          return () => active?.stop()
        }),
      )
      function settle() {
        pending = false
        active?.stop()
        if (surface.available) surface.set({ opacity: 1, scale: 1, x: 0, y: 0 })
      }
      watch(
        () => props.signal,
        (value, previous) => {
          if (value === previous) return
          void nextTick(() => {
            const { keyframes, transition } = momentMotion(theme.value, 'bump')
            play(draggable ? { y: [0, -2, 0] } : keyframes, transition)
          })
        },
        { flush: 'post' },
      )
      watch(
        () => props.refused,
        (value, previous) => {
          if (value === previous) return
          void nextTick(() => {
            const { keyframes, transition } = momentMotion(theme.value, 'shake')
            play(keyframes, transition)
          })
        },
        { flush: 'post' },
      )
      watch(
        () => props.lifted,
        (lifted) => {
          play(lift(lifted), componentMotion(theme.value, 'feedback'))
        },
        { flush: 'post' },
      )
      const size = props.fill ? { width: '100%', height: '100%' } : {}
      return () =>
        h(ui.Box, { ...attrs, ...size }, () =>
          h(
            ui.Box,
            {
              ...size,
              motionSurface: surface,
              ...(platform === 'web' ? { onFocusin: settle, 'data-workspace-cell': '' } : {}),
            },
            slots,
          ),
        )
    },
  })
}

/**
 * A decorative status dot. It pops in when its item becomes unread and shrinks away when it is
 * read, after `index` siblings, so reading everything lets the dots go out in a cascade. Its
 * room is always reserved; the item's own text reports the state.
 */
export function createStatusDot(ui: { Box: Component }) {
  return defineComponent({
    name: 'MavisStatusDot',
    props: {
      on: Boolean,
      index: { type: Number, default: 0 },
      color: { type: String, required: true },
    },
    setup(props) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      const leaving = ref(false)
      let generation = 0
      let active: MotionPlayback | undefined
      onScopeDispose(
        surface.use((owner) => {
          owner.set({ opacity: 1, scale: 1 })
          return () => active?.stop()
        }),
      )
      watch(
        () => props.on,
        (on) => {
          const token = ++generation
          leaving.value = !on && surface.available
          void nextTick(() => {
            if (token !== generation) return
            if (!surface.available) {
              leaving.value = false
              return
            }
            const { keyframes, transition } = momentMotion(theme.value, on ? 'pop' : 'leave')
            const delay = on ? 0 : momentStagger(theme.value, props.index, 8)
            const playback = surface.animate(keyframes, {
              ...transition,
              ...(delay ? { delay } : {}),
            })
            active = playback
            if (!on)
              void playback.finished.then(() => {
                if (token !== generation) return
                leaving.value = false
                if (surface.available) surface.set({ opacity: 1, scale: 1 })
              })
          })
        },
        { flush: 'post' },
      )
      return () =>
        h(ui.Box, {
          width: 10,
          height: 10,
          radius: 'full',
          backgroundColor: props.color,
          motionSurface: surface,
          accessibilityHidden: true,
          style: { flexShrink: 0, visibility: props.on || leaving.value ? 'visible' : 'hidden' },
        })
    },
  })
}

/**
 * A bell that swings when its count rises after mount. The count beside it carries the number;
 * the bell is decoration.
 */
export function createAttentionIcon(ui: { Icon: Component }) {
  return defineComponent({
    name: 'MavisAttentionIcon',
    props: {
      name: { type: String, required: true },
      count: { type: Number, default: 0 },
      still: Boolean,
      tone: { type: String, default: 'primary' },
    },
    setup(props) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      let active: MotionPlayback | undefined
      onScopeDispose(surface.use(() => () => active?.stop()))
      watch(
        () => props.count,
        (count, previous) => {
          if (props.still || count <= previous) return
          void nextTick(() => {
            if (!surface.available) return
            const { keyframes, transition } = ringMotion(theme.value)
            active = surface.animate(keyframes, transition)
          })
        },
        { flush: 'post' },
      )
      return () =>
        h(ui.Icon, {
          name: props.name,
          size: 22,
          tone: props.tone,
          motionSurface: surface,
          accessibilityHidden: true,
        })
    },
  })
}

/**
 * A marker with a ring that ripples out once when it appears and again each time `signal`
 * changes, as the scheduler's current-time dot does when the app moves the clock.
 */
export function createPulseMarker(ui: { Box: Component }) {
  return defineComponent({
    name: 'MavisPulseMarker',
    props: {
      color: { type: String, required: true },
      size: { type: Number, default: 10 },
      signal: { type: [Number, String], default: 0 },
    },
    setup(props) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      let active: MotionPlayback | undefined
      function ripple() {
        if (!surface.available) return
        const { keyframes, transition } = momentMotion(theme.value, 'ripple')
        active = surface.animate(
          { ...keyframes, scale: [1, 2.6] },
          { ...transition, duration: transition.duration * 2 },
        )
      }
      onScopeDispose(
        surface.use((owner) => {
          owner.set({ opacity: 0, scale: 1 })
          ripple()
          return () => active?.stop()
        }),
      )
      watch(
        () => props.signal,
        (value, previous) => {
          if (value !== previous) void nextTick(ripple)
        },
        { flush: 'post' },
      )
      return () =>
        h(ui.Box, { width: props.size, height: props.size, accessibilityHidden: true }, () => [
          h(ui.Box, {
            width: props.size,
            height: props.size,
            radius: 'full',
            backgroundColor: props.color,
            motionSurface: surface,
          }),
          h(ui.Box, {
            width: props.size,
            height: props.size,
            radius: 'full',
            backgroundColor: props.color,
          }),
        ])
    },
  })
}
