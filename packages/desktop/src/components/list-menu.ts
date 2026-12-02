import { defineComponent, h, type PropType } from 'vue'
import { choiceKey, resolveRadius, type ChoiceValue } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { shadowValue, typography } from '../style.js'
import { Anchored } from './anchored.js'
import { MIcon } from './text.js'

export interface ListMenuItem {
  value: ChoiceValue
  label: string
  disabled?: boolean
}

/**
 * The commands a drag or a swipe offers, as a short list above the screen: what the keyboard and a
 * secondary click reach instead of the gesture.
 */
export const ListMenu = defineComponent({
  name: 'MavisListMenu',
  props: {
    open: Boolean,
    anchor: [Object, Function] as PropType<NativeNode | (() => NativeNode | null | undefined)>,
    label: { type: String, required: true },
    items: { type: Array as PropType<readonly ListMenuItem[]>, required: true },
    identifier: String,
  },
  emits: { select: (_value: ChoiceValue) => true, close: () => true },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const entries = new Map<number, NativeNode>()
    function step(index: number, event: KeyEvent) {
      const order = props.items.map((_, at) => at).filter((at) => !props.items[at]!.disabled)
      const at = order.indexOf(index)
      const next =
        event.key === 'ArrowDown'
          ? order[(at + 1) % order.length]
          : event.key === 'ArrowUp'
            ? order[(at - 1 + order.length) % order.length]
            : event.key === 'Home'
              ? order[0]
              : event.key === 'End'
                ? order.at(-1)
                : undefined
      if (next === undefined) return false
      host.backend.focus(entries.get(next) ?? null)
      return true
    }
    return () => {
      const { colors } = theme.value
      return h(
        Anchored,
        {
          open: props.open,
          anchor: props.anchor,
          identifier: props.identifier,
          label: props.label,
          onDismiss: () => emit('close'),
        },
        () =>
          h(
            'view',
            {
              direction: 'column',
              align: 'stretch',
              minWidth: 180,
              paddingY: 4,
              radius: resolveRadius(theme.value, 'sm'),
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              shadow: shadowValue(theme.value.elevation.md),
            },
            props.items.map((item, index) =>
              h(
                'press',
                {
                  key: choiceKey(item.value),
                  ref: (node: unknown) => {
                    if (node) entries.set(index, node as NativeNode)
                    else entries.delete(index)
                  },
                  direction: 'row',
                  align: 'center',
                  gap: 8,
                  minHeight: 32,
                  paddingX: 12,
                  role: 'button',
                  label: item.label,
                  disabled: item.disabled || undefined,
                  opacity: item.disabled ? 0.45 : 1,
                  focusColor: colors.primary,
                  onKey: (event: KeyEvent) => step(index, event),
                  onPress: () => {
                    if (item.disabled) return
                    emit('select', item.value)
                    emit('close')
                  },
                },
                [
                  h('text', {
                    text: item.label,
                    ...typography(theme.value, host.backend.target, 'body'),
                    color: colors.text,
                    grow: 1,
                    shrink: 1,
                    accessibilityHidden: true,
                  }),
                ],
              ),
            ),
          ),
      )
    }
  },
})

/** A check box drawn for a selection: checked, partly checked or empty. */
export function checkMark(
  colors: { primary: string; onPrimary: string; surface: string; border: string },
  state: boolean | 'mixed',
) {
  return h(
    'view',
    {
      layout: 'layers',
      width: 18,
      height: 18,
      shrink: 0,
      radius: 5,
      borderWidth: state ? 0 : 1.5,
      borderColor: colors.border,
      backgroundColor: state ? colors.primary : colors.surface,
      accessibilityHidden: true,
    },
    state
      ? [
          h(MIcon, {
            name: state === 'mixed' ? 'minus' : 'check',
            size: 14,
            tone: 'onPrimary',
            native: { alignSelf: 'center', justifySelf: 'center' },
          }),
        ]
      : [],
  )
}
