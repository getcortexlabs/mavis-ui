import { h, nextTick, onBeforeUnmount, ref, watch, type ShallowRef } from 'vue'
import {
  choiceKey,
  nonNegative,
  resolveDimension,
  type ChoiceOption,
  type ChoiceValue,
  type Dimension,
  type MavisTheme,
} from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { DesktopPlayback, NativeNode } from '../node.js'
import { typography, type DesktopTarget } from '../style.js'

/** Width, grow and shrink of a control that takes its place in a row or a column. */
export function sizing(
  props: { width?: Dimension; grow: number; shrink?: number },
  shrink: number,
) {
  const width = resolveDimension(props.width)
  return {
    width: width === 'auto' ? undefined : width,
    grow: nonNegative(props.grow, 'grow'),
    shrink: nonNegative(props.shrink ?? shrink, 'shrink'),
  }
}

/** The label of a choice and the line that explains it, read through the control they name. */
export function captions(
  theme: MavisTheme,
  target: DesktopTarget,
  label: string,
  helper: string | undefined,
  grow = 0,
) {
  const { colors, space } = theme
  return h('view', { direction: 'column', gap: space.xs, grow, shrink: 1 }, [
    h('text', {
      text: label,
      ...typography(theme, target, 'body', '600'),
      color: colors.text,
      accessibilityHidden: true,
    }),
    helper
      ? h('text', {
          text: helper,
          ...typography(theme, target, 'caption'),
          color: colors.muted,
          accessibilityHidden: true,
        })
      : null,
  ])
}

/**
 * One tab stop for a group of choices, held by the selected one or the first available. Arrow
 * keys move it, request the choice and take the keyboard along, as a radio group does.
 */
export function useRoving(
  read: () => { options: readonly ChoiceOption[]; value: ChoiceValue | null },
  choose: (option: ChoiceOption) => void,
) {
  const host = useDesktopHost()
  const nodes = new Map<string, NativeNode>()
  const held = ref<string>()
  watch(
    () => read().value,
    () => {
      held.value = undefined
    },
  )
  onBeforeUnmount(() => nodes.clear())
  return {
    /** The key of the option that takes Tab. */
    stop() {
      const { options, value } = read()
      const enabled = options.filter((option) => !option.disabled)
      if (held.value && enabled.some((option) => choiceKey(option.value) === held.value))
        return held.value
      const selected = enabled.find((option) => option.value === value)
      return enabled.length ? choiceKey((selected ?? enabled[0]!).value) : undefined
    },
    move(option: ChoiceOption) {
      const key = choiceKey(option.value)
      held.value = key
      choose(option)
      // The option takes Tab once it is patched; the keyboard follows after the layout.
      void nextTick(() =>
        host.afterLayout(() => {
          const node = nodes.get(key)
          if (node?.native) host.backend.focus(node)
        }),
      )
    },
    bind: (key: string) => (node: unknown) => {
      if (node) nodes.set(key, node as NativeNode)
      else nodes.delete(key)
    },
  }
}

/** A part that jumps to a new place in the layout travels there instead. */
export function useSlide(node: ShallowRef<NativeNode | undefined>, offset: () => number) {
  const host = useDesktopHost()
  const { theme } = useMavisTheme()
  let active: DesktopPlayback | undefined
  watch(
    offset,
    (next, previous) => {
      const target = node.value
      if (!target || previous === undefined || next === previous) return
      active?.cancel()
      const motion = host.motion(target)
      motion.animate('x', previous - next, { reducedMotion: true })
      host.afterLayout(() => {
        if (node.value !== target) return
        const { enterDuration, ease } = theme.value.motion
        active = motion.animate('x', 0, {
          duration: enterDuration * 1.5,
          ease,
          reducedMotion: host.reducedMotion(),
        })
      })
    },
    { flush: 'post' },
  )
  onBeforeUnmount(() => active?.cancel())
}
