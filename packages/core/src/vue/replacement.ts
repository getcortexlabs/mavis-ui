import {
  defineComponent,
  h,
  markRaw,
  onScopeDispose,
  shallowRef,
  watch,
  type Component,
  type InjectionKey,
  type PropType,
  type VNodeChild,
} from '@vue/runtime-core'
import { createMotionSurface, type MotionPlayback, type MotionSurface } from '../experimental.js'
import { replacementMotion, type ReplacementMotion } from '../motion.js'
import type { Space } from '../theme/types.js'
import { useMavisTheme } from './theme.js'
import { withinTextMotionBudget } from './text-motion-budget.js'

/** One presentation of content that is replaced in place. */
export interface ReplacementCopy<T> {
  readonly key: number
  readonly value: T
  /**
   * A leaving copy is decoration only: the renderer hides it from assistive technology and keeps
   * it out of the layout, so the incoming value is the one announced, at once.
   */
  readonly leaving: boolean
  readonly surface: MotionSurface
}

export interface ReplacementOptions<T> {
  motion: ReplacementMotion | (() => ReplacementMotion)
  /** The first value arrives as well, instead of being in place from the first frame. */
  appear?: boolean
  /** Two values that are one presentation: the copy takes the new value without motion. */
  same?: (next: T, current: T) => boolean
}

/**
 * Copies of content that changes in place. A changed value leaves on its own surface while the new
 * one arrives on another, so the two cross; `null` or `undefined` leaves without a successor. A
 * copy whose surface is not bound (server render, a detached view) is replaced at once.
 */
export function useReplacement<T>(
  read: () => T | null | undefined,
  options: ReplacementOptions<T>,
) {
  const { theme } = useMavisTheme()
  const copies = shallowRef<readonly ReplacementCopy<T>[]>([])
  const owned = new Map<number, { release(): void; playback?: MotionPlayback }>()
  const recipe = () =>
    replacementMotion(
      theme.value,
      typeof options.motion === 'function' ? options.motion() : options.motion,
    )
  let next = 0
  function create(value: T, enter: boolean): ReplacementCopy<T> {
    const key = next++
    const surface = markRaw(createMotionSurface())
    const entry: { release(): void; playback?: MotionPlayback } = { release() {} }
    let arriving = enter
    owned.set(key, entry)
    entry.release = surface.use((owner) => {
      const { enter, rest } = recipe()
      if (arriving) {
        arriving = false
        entry.playback = owner.animate(enter.keyframes, enter.transition)
      } else owner.set(rest)
      return () => entry.playback?.stop()
    })
    return markRaw({ key, value, leaving: false, surface })
  }
  function forget(key: number) {
    const entry = owned.get(key)
    if (!entry) return false
    owned.delete(key)
    entry.release()
    return true
  }
  function leave(copy: ReplacementCopy<T>) {
    const entry = owned.get(copy.key)
    if (!entry || !copy.surface.available) {
      forget(copy.key)
      return undefined
    }
    const { exit } = recipe()
    const playback = copy.surface.animate(exit.keyframes, exit.transition)
    entry.playback = playback
    const done = () => {
      if (forget(copy.key)) copies.value = copies.value.filter((item) => item.key !== copy.key)
    }
    void playback.finished.then(done, done)
    return markRaw({ ...copy, leaving: true })
  }
  const initial = read()
  if (initial !== null && initial !== undefined)
    copies.value = [create(initial, options.appear ?? false)]
  watch(
    read,
    (value) => {
      const list = copies.value
      const current = list.find((copy) => !copy.leaving)
      const present = value !== null && value !== undefined
      if (current && present && (options.same ?? Object.is)(value, current.value)) {
        if (value !== current.value)
          copies.value = list.map((copy) => (copy === current ? markRaw({ ...copy, value }) : copy))
        return
      }
      if (!current && !present) return
      const updated: ReplacementCopy<T>[] = []
      for (const copy of list) {
        if (copy !== current) updated.push(copy)
        else {
          const leaving = leave(copy)
          if (leaving) updated.push(leaving)
        }
      }
      if (present) updated.push(create(value, true))
      copies.value = updated
    },
    { flush: 'pre' },
  )
  onScopeDispose(() => {
    for (const key of [...owned.keys()]) forget(key)
  })
  return copies
}

/**
 * A layer that fades with `visible`, on the replacement fade: initials under a photo that arrives
 * or leaves. The first state is in place at once.
 */
export function useFadeState(visible: () => boolean) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let playback: MotionPlayback | undefined
  onScopeDispose(
    surface.use((owner) => {
      owner.set({ opacity: visible() ? 1 : 0 })
      return () => playback?.stop()
    }),
  )
  watch(
    visible,
    (value) => {
      if (!surface.available) return
      const { enter, exit } = replacementMotion(theme.value, 'fade')
      playback = surface.animate({ opacity: value ? 1 : 0 }, (value ? enter : exit).transition)
    },
    { flush: 'post' },
  )
  return surface
}

/**
 * Content on its way out after being replaced: the previous picture of an image or an avatar, a
 * placeholder under its content. The renderer keeps it on screen and binds this surface when the
 * successor is in place; it fades out on the same curve the successor fades in, then `left` lets
 * the renderer drop it.
 */
export function useHandover(left: () => void) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  onScopeDispose(
    surface.use((owner) => {
      const { exit } = replacementMotion(theme.value, 'fade')
      const playback = owner.animate(exit.keyframes, exit.transition)
      let bound = true
      void playback.finished.then(() => {
        if (bound) left()
      })
      return () => {
        bound = false
        playback.stop()
      }
    }),
  )
  return surface
}

/**
 * A glyph that turns into the next one: the outgoing glyph spins away while the incoming one spins
 * in, in the same place. Every copy is decoration; the owner names the control.
 */
export function createTurn(ui: { Box: Component }) {
  return defineComponent({
    name: 'MavisTurn',
    inheritAttrs: false,
    props: {
      value: { type: [String, Number] as PropType<string | number>, required: true as const },
      ink: String,
      label: String,
    },
    setup(props, { attrs, slots }) {
      const copies = useReplacement(
        () => ({ value: props.value, ink: props.ink, label: props.label }),
        { motion: 'turn', same: (a, b) => a.value === b.value },
      )
      return () =>
        h(ui.Box, attrs, () =>
          copies.value.map((copy) =>
            h(
              ui.Box,
              {
                key: copy.key,
                motionSurface: copy.surface,
                accessibilityHidden: true,
              },
              () => slots.default?.({ ...copy.value, leaving: copy.leaving }),
            ),
          ),
        )
    },
  })
}

/**
 * The leading glyph of a popover's own trigger, lent by the component that composes the popover
 * (the speed dial turns its plus into a close mark). Consumed by the nearest popover only.
 */
export const popoverTriggerGlyph: InjectionKey<(() => VNodeChild) | undefined> = Symbol(
  'mavis-popover-trigger-glyph',
)

export const fieldMessageProps = {
  text: { type: String, default: '' },
  tone: { type: String as PropType<'muted' | 'danger'>, default: 'muted' },
  variant: { type: String as PropType<'caption' | 'body'>, default: 'caption' },
  /** The live message's id, for the control it describes. A leaving copy never carries it. */
  id: { type: String, default: undefined },
  /**
   * The gap the parent leaves before the message. The message takes it inside its own height, so
   * it eases from nothing instead of jumping by the gap.
   */
  gap: { type: [String, Number] as PropType<Space | number>, default: 0 },
}

export interface FieldMessageValue {
  text: string
  tone: 'muted' | 'danger'
}

/** The copies of a field message: helper and error cross, and an empty message leaves. */
export function useFieldMessage(props: { text: string; tone: 'muted' | 'danger' }) {
  return useReplacement<FieldMessageValue>(
    () => (props.text ? { text: props.text, tone: props.tone } : null),
    {
      motion: 'message',
      same: (next, current) => next.text === current.text && next.tone === current.tone,
    },
  )
}

/**
 * A short text that rolls into its next value, as a count does: digits that differ slide out
 * while their successors slide in. A long text, or a target that cannot roll, swaps at once.
 */
export function useTextRoll(
  surface: () => MotionSurface | undefined,
  value: () => string | number,
) {
  const { theme } = useMavisTheme()
  let playback: MotionPlayback | undefined
  watch(
    value,
    (next, previous) => {
      const target = surface()
      if (
        !target?.available ||
        !withinTextMotionBudget(String(next)) ||
        !withinTextMotionBudget(String(previous))
      )
        return
      const motion = theme.value.motion
      try {
        playback = target.rollTo(next, {
          duration: motion.releaseDuration,
          bounce: Math.min(0.3, motion.releaseBounce),
          stagger: 24,
          tabular: false,
        })
      } catch {
        // Decoration only: the new text is already in place.
      }
    },
    { flush: 'pre' },
  )
  onScopeDispose(() => playback?.stop())
}
