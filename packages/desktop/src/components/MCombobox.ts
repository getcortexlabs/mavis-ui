import { defineComponent, h, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { choiceKey, nonNegative } from '@getcortexlabs/mavis-core'
import {
  comboboxEmits,
  comboboxProps,
  useCombobox,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs, typography } from '../style.js'
import { Anchored } from './anchored.js'
import { MButton } from './actions.js'
import {
  FieldEditor,
  fieldAction,
  listSurface,
  optionRow,
  reveal,
  useListHeight,
  widthOf,
} from './field.js'

interface Field {
  editor?: NativeNode
  box?: NativeNode
  focus(): void
  blur(): void
}

/**
 * A field that searches as it is typed in. The field keeps the keyboard: the arrows move in the
 * results below it and Enter takes one, as a list of suggestions does.
 */
export const MCombobox = defineComponent({
  name: 'MCombobox',
  inheritAttrs: false,
  props: comboboxProps,
  emits: comboboxEmits,
  setup(props, { attrs, emit, expose }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const host = useDesktopHost()
    const combo = useCombobox(props, emit)
    const field = ref<Field>()
    const rows = new Map<string, NativeNode>()
    const list = useListHeight()
    let timer: ReturnType<typeof setTimeout> | undefined
    const focus = () => {
      if (!props.disabled) field.value?.focus()
    }
    const blur = () => {
      combo.close()
      field.value?.blur()
    }
    expose({ focus, blur })
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled) blur()
      },
    )
    watch(combo.active, (key) => {
      void nextTick(() => reveal(host, list.scroller.value, key ? rows.get(key) : undefined))
    })
    onBeforeUnmount(() => clearTimeout(timer))
    function key(event: KeyEvent) {
      if (props.disabled || event.mod || event.alt) return false
      if (event.key === 'Enter') {
        // The field commits a value; Enter never submits anything else.
        if (combo.state.value.status === 'error') combo.retry()
        else combo.commit()
        return true
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        combo.move(event.key === 'ArrowDown' ? 1 : -1)
        return true
      }
      return false
    }
    return () => {
      const target = host.backend.target
      const { colors } = theme.value
      const open = combo.open.value && !props.disabled
      const state = combo.state.value
      const selected = combo.selected.value
      const outer = hostAttrs(
        'MCombobox',
        { accessibilityHidden: props.accessibilityHidden },
        attrs,
      )
      const identifier = (outer.identifier as string | undefined) ?? props.id
      delete outer.identifier
      const busy = state.status === 'loading' || state.status === 'debouncing'
      const status = busy
        ? props.loadingText
        : state.status === 'error'
          ? props.searchErrorText
          : state.status === 'empty'
            ? props.emptyText
            : state.status === 'idle'
              ? props.idleText
              : state.limited
                ? props.limitedText
                : ''
      const caption = (text: string, tone: string) =>
        h('text', {
          text,
          ...typography(theme.value, target, 'caption'),
          color: tone,
          paddingX: 10,
          paddingY: 6,
        })
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 6,
          width: widthOf(props.width),
          grow: nonNegative(props.grow, 'grow'),
          shrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
          ...outer,
        },
        [
          h(
            FieldEditor,
            {
              ref: field,
              identifier,
              label: props.label,
              spoken: props.accessibilityLabel,
              value: props.query,
              placeholder: props.placeholder,
              helperText: props.helperText,
              error: props.error,
              disabled: props.disabled,
              onInput: (value: string) => combo.edit(value),
              onKey: key,
              onFocus: () => {
                combo.show()
                emit('focus')
              },
              onBlur: () => {
                emit('blur')
                clearTimeout(timer)
                // A click on a result keeps the keyboard here; anywhere else that takes it closes.
                timer = setTimeout(() => {
                  if (host.backend.focused() !== field.value?.editor) combo.close()
                })
              },
            },
            {
              trailing: () =>
                props.clearable && (props.query || props.modelValue !== null)
                  ? fieldAction(theme.value, {
                      icon: 'x',
                      label: props.clearLabel,
                      disabled: props.disabled,
                      focusable: false,
                      onPress: () => {
                        combo.clear()
                        focus()
                      },
                    })
                  : null,
            },
          ),
          selected && props.query !== selected.label
            ? h('text', {
                text: selected.label,
                ...typography(theme.value, target, 'caption'),
                color: colors.primary,
              })
            : null,
          h(
            Anchored,
            {
              open,
              anchor: () => field.value?.box,
              matchWidth: true,
              trap: false,
              modal: false,
              identifier: identifier && `${identifier}-results`,
              label: props.label,
              role: 'list',
              onDismiss: () => combo.cancel(),
            },
            {
              default: ({ available }: { available: { height: number } }) =>
                listSurface(theme.value, [
                  state.options.length
                    ? h(
                        'scroll',
                        {
                          ref: list.scroller,
                          scroll: 'y',
                          direction: 'column',
                          align: 'stretch',
                          gap: 2,
                          height: list.limit(Math.min(320, available.height - 60)),
                        },
                        state.options.map((option) => {
                          const id = choiceKey(option.value)
                          return optionRow(theme.value, target, {
                            key: id,
                            label: option.label,
                            helperText: option.helperText,
                            selected: option.value === props.modelValue,
                            active: combo.active.value === id,
                            disabled: Boolean(option.disabled),
                            mark: 'check',
                            role: 'radio',
                            focusable: false,
                            track: (key, node) => {
                              if (node) rows.set(key, node)
                              else rows.delete(key)
                            },
                            onPress: () => combo.choose(option),
                          })
                        }),
                      )
                    : null,
                  status
                    ? h('view', { direction: 'row', align: 'center', gap: 8, role: 'status' }, [
                        busy ? h('spinner', { size: 14, color: colors.primary, shrink: 0 }) : null,
                        caption(status, state.status === 'error' ? colors.danger : colors.muted),
                      ])
                    : null,
                  state.status === 'error'
                    ? h('view', { direction: 'row', justify: 'start', paddingX: 6 }, [
                        h(MButton, {
                          text: props.retryLabel,
                          variant: 'secondary',
                          size: 'sm',
                          disabled: props.disabled,
                          onClick: () => combo.retry(),
                        }),
                      ])
                    : null,
                ]),
            },
          ),
        ],
      )
    }
  },
})
