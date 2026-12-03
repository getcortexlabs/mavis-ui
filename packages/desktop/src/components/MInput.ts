import { defineComponent, h, ref } from 'vue'
import { nonNegative, resolveRadius, validateInput } from '@getcortexlabs/mavis-core'
import {
  inputEmits,
  inputProps,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { familyOf, hostAttrs, typography } from '../style.js'
import { MIcon } from './text.js'

const contentTypes: Record<string, string> = {
  email: 'email',
  username: 'username',
  'current-password': 'password',
  'new-password': 'new-password',
  'one-time-code': 'one-time-code',
  tel: 'tel',
  url: 'url',
}

export const MInput = defineComponent({
  name: 'MInput',
  inheritAttrs: false,
  props: inputProps,
  emits: inputEmits,
  setup(props, { attrs, emit, expose }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const host = useDesktopHost()
    const editor = useNode()
    const focused = ref(false)
    expose({
      focus: () => host.backend.focus(editor.value ?? null),
      blur: () => {
        if (focused.value) host.backend.focus(null)
      },
    })
    return () => {
      validateInput(props)
      const rest = attrs
      const { colors } = theme.value
      const tokens = theme.value.components.input
      const fontSize = tokens.fontSize ?? theme.value.typography.body.fontSize
      const message = props.error || props.helperText
      const action = props.trailingAction
      const outer = hostAttrs('MInput', { accessibilityHidden: props.accessibilityHidden }, rest)
      const identifier = (outer.identifier as string | undefined) ?? props.id
      delete outer.identifier
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 6,
          width: props.width === 'auto' ? undefined : props.width,
          grow: nonNegative(props.grow, 'grow'),
          shrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
          opacity: props.disabled ? 0.45 : 1,
          ...outer,
        },
        [
          h('text', {
            text: props.label,
            ...typography(theme.value, host.backend.target, 'caption', '600'),
            color: props.error ? colors.danger : colors.text,
            accessibilityHidden: true,
          }),
          h(
            'view',
            {
              direction: 'row',
              align: props.multiline ? 'start' : 'center',
              gap: 8,
              paddingX: tokens.paddingX,
              paddingY: tokens.paddingY,
              backgroundColor: props.readonly ? colors.elevated : colors.surface,
              borderWidth: focused.value || props.error ? 2 : 1,
              borderColor: props.error
                ? colors.danger
                : focused.value
                  ? colors.primary
                  : colors.border,
              radius: resolveRadius(theme.value, tokens.radius),
            },
            [
              props.icon ? h(MIcon, { name: props.icon, tone: 'muted' }) : null,
              h('input', {
                ref: editor,
                identifier,
                label: props.label,
                value: props.modelValue,
                placeholder: props.placeholder,
                secure: props.type === 'password' || undefined,
                multiline: props.multiline || undefined,
                rows: props.multiline ? props.rows : undefined,
                readonly: props.readonly || undefined,
                disabled: props.disabled || undefined,
                required: props.required || undefined,
                invalid: Boolean(props.error) || undefined,
                maxLength: props.maxLength,
                autocorrect: props.autocorrect,
                contentType:
                  contentTypes[props.autocomplete ?? ''] ??
                  contentTypes[props.type === 'text' ? '' : props.type],
                help: message || undefined,
                fontSize,
                fontWeight: tokens.fontWeight,
                fontFamily: familyOf(theme.value, host.backend.target, tokens.fontFamily),
                lineHeight: tokens.lineHeight,
                color: colors.text,
                placeholderColor: colors.muted,
                width: 0,
                grow: 1,
                onInput: (value: string) => emit('update:modelValue', value),
                onSubmit: (value: string) => emit('submit', value),
                onEscape: () => emit('escape'),
                onFocus: () => {
                  focused.value = true
                  emit('focus')
                },
                onBlur: () => {
                  focused.value = false
                  emit('blur')
                },
              }),
              action
                ? h(
                    'press',
                    {
                      direction: 'row',
                      justify: 'center',
                      align: 'center',
                      width: 28,
                      height: 28,
                      radius: 14,
                      shrink: 0,
                      opacity: action.disabled ? 0.45 : 1,
                      disabled: action.disabled || props.disabled || undefined,
                      role: 'button',
                      label: action.label,
                      focusColor: colors.primary,
                      onPress: () => emit('action'),
                    },
                    [h(MIcon, { name: action.icon, tone: 'muted' })],
                  )
                : props.trailingIcon
                  ? h(MIcon, { name: props.trailingIcon, tone: 'muted' })
                  : null,
            ],
          ),
          message
            ? h('text', {
                text: message,
                ...typography(theme.value, host.backend.target, 'caption'),
                color: props.error ? colors.danger : colors.muted,
                accessibilityHidden: true,
              })
            : null,
        ],
      )
    }
  },
})
