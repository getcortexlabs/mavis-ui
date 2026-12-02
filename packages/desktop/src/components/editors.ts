import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  type SlotsType,
  type VNode,
} from 'vue'
import { resolveRadius, resolveSpace, type ComposerMessage } from '@getcortexlabs/mavis-core'
import {
  composerProps,
  searchBarProps,
  tagInputProps,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs, typography } from '../style.js'
import { MButton } from './actions.js'
import { MInput } from './MInput.js'
import { FieldEditor, fieldAction, tagChip, within } from './field.js'

interface Field {
  editor?: NativeNode
  focus(): void
  blur(): void
}

/** The identifier of a component's control, taken from `id` or `testId`. */
function split(name: string, attrs: Record<string, unknown>, id?: string) {
  const outer = hostAttrs(name, {}, attrs)
  const identifier = (outer.identifier as string | undefined) ?? id
  delete outer.identifier
  return { outer, identifier }
}

export const MSearchBar = defineComponent({
  name: 'MSearchBar',
  inheritAttrs: false,
  props: searchBarProps,
  emits: {
    'update:modelValue': (_value: string) => true,
    submit: (_value: string) => true,
    clear: () => true,
    cancel: () => true,
  },
  setup(props, { attrs, emit, expose }) {
    const { theme } = useMavisTheme()
    const field = ref<Field>()
    const focus = () => field.value?.focus()
    const blur = () => field.value?.blur()
    expose({ focus, blur })
    function clear() {
      if (props.disabled || !props.modelValue) return
      emit('update:modelValue', '')
      emit('clear')
      void nextTick(focus)
    }
    return () => {
      const { outer, identifier } = split('MSearchBar', attrs, props.id)
      return h('view', { direction: 'row', align: 'end', gap: 8, ...outer }, [
        h(
          FieldEditor,
          {
            ref: field,
            identifier,
            label: props.label,
            placeholder: props.placeholder,
            value: props.modelValue,
            disabled: props.disabled,
            icon: 'search',
            busy: props.searching,
            width: 0,
            grow: 1,
            onInput: (value: string) => {
              if (!props.disabled) emit('update:modelValue', value)
            },
            onSubmit: (value: string) => {
              if (!props.disabled) emit('submit', value)
            },
            // Escape empties a search field, as the system's own search fields do.
            onKey: (event: KeyEvent) => {
              if (event.key !== 'Escape' || event.mod || !props.modelValue) return false
              clear()
              return true
            },
          },
          {
            trailing: () =>
              props.modelValue
                ? fieldAction(theme.value, {
                    icon: 'x',
                    label: props.clearLabel,
                    disabled: props.disabled,
                    onPress: clear,
                  })
                : null,
          },
        ),
        props.showCancel
          ? h(MButton, {
              text: props.cancelLabel,
              variant: 'ghost',
              disabled: props.disabled,
              onClick: () => {
                if (props.disabled || !props.showCancel) return
                blur()
                emit('cancel')
              },
            })
          : null,
      ])
    }
  },
})

export const MTagInput = defineComponent({
  name: 'MTagInput',
  inheritAttrs: false,
  props: tagInputProps,
  emits: { 'update:modelValue': (_value: string[]) => true },
  setup(props, { attrs, emit, expose }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const field = ref<Field>()
    const draft = ref('')
    let version = 0
    const focus = () => field.value?.focus()
    expose({ focus, blur: () => field.value?.blur() })
    function add(value: string, finish: boolean, fromEditor = false) {
      if (props.disabled) return
      const parts = value.split(/[,\r\n]+/)
      const tail = finish ? '' : (parts.pop() ?? '')
      const result = [...props.modelValue]
      const seen = new Set(result.map((tag) => tag.trim().toLowerCase()))
      const remaining: string[] = []
      for (const part of parts) {
        const tag = part.trim()
        const key = tag.toLowerCase()
        if (!tag || seen.has(key)) continue
        seen.add(key)
        if (result.length < (props.maxTags ?? Infinity)) result.push(tag)
        else remaining.push(tag)
      }
      const next = [...remaining, tail].filter(Boolean).join(', ')
      const current = ++version
      // The editor already shows what was typed: it takes the text first, then what is left of it.
      if (fromEditor && next !== value) {
        draft.value = value
        void nextTick(() => {
          if (current === version) draft.value = next
        })
      } else draft.value = next
      if (result.length !== props.modelValue.length) emit('update:modelValue', result)
    }
    function remove(index: number) {
      if (!props.disabled && index >= 0)
        emit(
          'update:modelValue',
          props.modelValue.filter((_, position) => position !== index),
        )
    }
    return () => {
      if (props.maxTags !== undefined && (!Number.isInteger(props.maxTags) || props.maxTags < 0))
        throw new RangeError('maxTags must be a nonnegative integer.')
      const target = host.backend.target
      const { outer, identifier } = split('MTagInput', attrs, props.id)
      return h('view', { direction: 'column', align: 'stretch', gap: 8, ...outer }, [
        h(
          FieldEditor,
          {
            ref: field,
            identifier,
            label: props.label,
            placeholder: props.placeholder,
            value: draft.value,
            disabled: props.disabled,
            onInput: (text: string) =>
              add(text, /[,\r\n]/.test(text) && text.length > draft.value.length + 1, true),
            onSubmit: (text: string) => add(text, true),
            // Backspace in an empty editor takes the last tag away.
            onKey: (event: KeyEvent) => {
              if (event.key !== 'Backspace' || event.mod || event.alt || draft.value) return false
              if (!props.modelValue.length || props.disabled) return false
              remove(props.modelValue.length - 1)
              return true
            },
          },
          {
            trailing: () =>
              draft.value.trim()
                ? fieldAction(theme.value, {
                    icon: 'plus',
                    label: props.addLabel,
                    disabled: props.disabled,
                    onPress: () => {
                      add(draft.value, true)
                      void nextTick(focus)
                    },
                  })
                : null,
          },
        ),
        props.modelValue.length
          ? h(
              'view',
              { direction: 'row', wrap: true, gap: 6, align: 'center' },
              props.modelValue.map((tag, index) =>
                tagChip(theme.value, target, {
                  key: tag,
                  text: tag,
                  removeLabel: `${props.removeLabel} ${tag}`,
                  disabled: props.disabled,
                  onRemove: () => remove(index),
                }),
              ),
            )
          : null,
      ])
    }
  },
})

export const MComposer = defineComponent({
  name: 'MComposer',
  inheritAttrs: false,
  props: composerProps,
  emits: {
    'update:modelValue': (_value: string) => true,
    'update:attachments': (_value: unknown[]) => true,
    submit: (_message: ComposerMessage) => true,
    attach: () => true,
    focus: () => true,
    blur: () => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, expose, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const root = useNode()
    const editor = ref<{ focus(): void; blur(): void }>()
    const blocked = computed(() => props.disabled || props.readonly || props.loading)
    const canSend = computed(
      () => !blocked.value && Boolean(props.modelValue.trim() || props.attachments.length),
    )
    const remaining = computed(() =>
      props.counter && props.maxLength !== undefined
        ? Math.max(0, props.maxLength - props.modelValue.length)
        : undefined,
    )
    function submit() {
      if (!canSend.value) return
      emit('submit', {
        text: props.modelValue,
        attachments: props.attachments.map((attachment) => ({ ...attachment })),
      })
    }
    expose({ focus: () => editor.value?.focus(), blur: () => editor.value?.blur() })
    let stop: (() => void) | undefined
    // Command-Return on the Mac and Control-Enter on Windows send from anywhere in the composer.
    onMounted(() => {
      stop = host.onKey((event) => {
        if (!props.shortcut || event.key !== 'Enter' || !event.mod || event.alt) return false
        if (!within(host.backend.focused(), root.value)) return false
        submit()
        return true
      })
    })
    onBeforeUnmount(() => stop?.())
    return () => {
      const ids = new Set(props.attachments.map((attachment) => attachment.id))
      if (ids.size !== props.attachments.length)
        throw new TypeError('Composer attachments require unique ids.')
      const target = host.backend.target
      const { colors } = theme.value
      const tokens = theme.value.components.card
      const outer = hostAttrs('MComposer', { accessibilityLabel: props.label }, attrs)
      const left = remaining.value
      const near = Math.max(1, Math.ceil((props.maxLength ?? 0) * 0.1))
      return h(
        'view',
        {
          ref: root,
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'sm'),
          paddingX: resolveSpace(theme.value, 'md'),
          paddingY: resolveSpace(theme.value, 'md'),
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          radius: resolveRadius(theme.value, tokens.radius),
          role: 'group',
          ...outer,
        },
        [
          h(MInput, {
            ref: editor,
            id: props.id,
            label: props.label,
            modelValue: props.modelValue,
            multiline: true,
            rows: props.rows,
            maxLength: props.maxLength,
            placeholder: props.placeholder,
            error: props.error,
            disabled: props.disabled,
            readonly: props.readonly || props.loading,
            'onUpdate:modelValue': (value: string) => {
              if (!blocked.value) emit('update:modelValue', value)
            },
            onFocus: () => emit('focus'),
            onBlur: () => emit('blur'),
          }),
          props.attachments.length
            ? h(
                'view',
                { direction: 'row', wrap: true, gap: 6, align: 'center' },
                props.attachments.map((attachment) =>
                  tagChip(theme.value, target, {
                    key: attachment.id,
                    text: attachment.name,
                    removeLabel: `${props.removeLabel}: ${attachment.name}`,
                    disabled: blocked.value,
                    onRemove: () => {
                      if (!blocked.value)
                        emit(
                          'update:attachments',
                          props.attachments.filter((item) => item.id !== attachment.id),
                        )
                    },
                  }),
                ),
              )
            : null,
          ...(slots.default?.() ?? []),
          h('view', { direction: 'row', align: 'center', gap: 8, wrap: true }, [
            props.attachable
              ? h(MButton, {
                  text: props.attachLabel,
                  icon: 'paperclip',
                  variant: 'ghost',
                  size: 'sm',
                  disabled: blocked.value,
                  onClick: () => {
                    if (!blocked.value) emit('attach')
                  },
                })
              : null,
            h('view', { width: 0, grow: 1 }),
            left !== undefined
              ? h('text', {
                  text: String(left),
                  ...typography(theme.value, target, 'caption'),
                  color: left === 0 ? colors.danger : left <= near ? colors.warning : colors.muted,
                  label: `${left} ${props.counterLabel}`,
                  role: 'status',
                })
              : null,
            h(MButton, {
              text: props.sendLabel,
              icon: 'arrow-up',
              size: 'sm',
              disabled: !canSend.value && !props.loading,
              loading: props.loading,
              loadingText: props.sendingLabel,
              onClick: submit,
            }),
          ]),
        ],
      )
    }
  },
})
