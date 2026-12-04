import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type Component,
} from 'vue'
import { normalizePin, resolveRadius, type InputHandle } from '@getcortexlabs/mavis-core'
import {
  createConfiguratorControls,
  createDiscoveryControls,
  pinInputProps,
  useComponentMoment,
  useMavisTheme,
  usePinInput,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { useMotionSurface } from '../motion.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { familyOf, hostAttrs, typography } from '../style.js'
import { MButton } from './actions.js'
import { MInput } from './MInput.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MIcon, MText } from './text.js'
import { MCheckbox } from './choices.js'
import { FieldMessage } from './field.js'
import { MSlider } from './sliders.js'

/** The shared factories build more than this family; those parts are never rendered here. */
const elsewhere = defineComponent({
  name: 'MavisElsewhere',
  setup() {
    throw new Error('This part of a shared control has no desktop implementation yet.')
  },
})

/**
 * MInput, with the keys a shared control asks for while the editor has the keyboard. The shared
 * controls describe them as the Web key event they take.
 */
const KeyedInput = defineComponent({
  name: 'MavisKeyedInput',
  inheritAttrs: false,
  setup(_, { attrs, expose }) {
    const host = useDesktopHost()
    const field = ref<InputHandle>()
    let stop: (() => void) | undefined
    const release = () => {
      stop?.()
      stop = undefined
    }
    onBeforeUnmount(release)
    expose({
      focus: () => field.value?.focus(),
      blur: () => field.value?.blur(),
    } satisfies InputHandle)
    const editor = () => {
      const find = (node: NativeNode | undefined): NativeNode | undefined =>
        node?.kind === 'input' ? node : node?.children.map(find).find(Boolean)
      return find((field.value as { $el?: NativeNode } | undefined)?.$el)
    }
    return () => {
      const { onKeydown, onFocus, onBlur, ...rest } = attrs as Record<string, any>
      return h(MInput as Component, {
        ...rest,
        ref: field,
        onFocus: () => {
          release()
          if (onKeydown)
            stop = host.onKey((event: KeyEvent) => {
              // The keyboard may have left without the editor saying so.
              if (host.backend.focused() !== editor()) {
                release()
                return false
              }
              if (event.mod || event.alt) return false
              let kept = false
              ;(attrs.onKeydown as typeof onKeydown)?.({
                key: event.key,
                isComposing: false,
                preventDefault: () => {
                  kept = true
                },
              })
              return kept
            })
          onFocus?.()
        },
        onBlur: () => {
          release()
          onBlur?.()
        },
      })
    }
  },
})

/**
 * A star as the shared rating draws it. An icon without a name is already hidden from assistive
 * technology, which is all the shared star asks of it.
 */
function unnamed(component: Component) {
  return defineComponent({
    name: 'MavisUnnamed',
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => {
        const { accessibilityHidden: _hidden, ...rest } = attrs
        return h(component, rest, slots)
      }
    },
  })
}

// The desktop has a hardware keyboard and reads the attributes of the Web branch (a role and an
// accessible name), so the shared controls are built as they are for the browser.
export const { MNumberInput } = createConfiguratorControls(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Input: KeyedInput,
    Chip: elsewhere,
    Checkbox: MCheckbox,
    Sheet: elsewhere,
    FieldMessage,
    focusTrigger: (component) => (component as InputHandle | undefined)?.focus?.(),
  },
  'web',
)

export const { MRating } = createDiscoveryControls(
  {
    Column: MColumn,
    Row: MRow,
    Box: MBox,
    Text: MText,
    Button: unnamed(MButton),
    Icon: unnamed(MIcon),
    Slider: MSlider,
    Calendar: elsewhere,
  },
  'web',
)

/**
 * One editor per digit. Typing moves the keyboard to the next one, Backspace in an empty one goes
 * back, and a pasted code fills the editors from the one it was pasted into.
 */
export const MPinInput = defineComponent({
  name: 'MPinInput',
  inheritAttrs: false,
  props: pinInputProps,
  emits: ['update:modelValue', 'complete', 'focus', 'blur'],
  setup(props, { attrs, emit, expose }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const state = usePinInput(props, emit)
    const editors: (NativeNode | undefined)[] = []
    const row = useNode()
    const message = useNode()
    const refusal = useComponentMoment(
      () => props.error,
      (error, previous) => (error && !previous ? 'shake' : false),
    )
    useMotionSurface(() => refusal.surface, row)
    useMotionSurface(() => state.feedback, message)
    let active = -1
    let leaving: ReturnType<typeof setTimeout> | undefined
    onBeforeUnmount(() => clearTimeout(leaving))
    const last = computed(() => Math.min(state.value.value.length, props.length - 1))
    function focus(index: number) {
      // A digit that has just become editable takes the keyboard once its editor is enabled.
      void nextTick(() =>
        host.afterLayout(() => {
          const editor = editors[index]
          if (editor?.native && !props.disabled) host.backend.focus(editor)
        }),
      )
    }
    function input(index: number, raw: string) {
      const value = state.value.value
      const typed = normalizePin(raw, props.length)
      const old = value[index] ?? ''
      let next: string
      if (!typed) next = value.slice(0, index) + value.slice(index + 1)
      else if (typed.length === 1 || (typed.length === 2 && old && typed.includes(old)))
        next =
          value.slice(0, index) +
          (typed.length === 1 ? typed : typed[0] === old ? typed[1] : typed[0]) +
          value.slice(index + 1)
      else next = value.slice(0, index) + typed
      const pasted = typed.length > 1 && !(typed.length === 2 && old && typed.includes(old))
      const result = state.change(next)
      // The editor shows what the model holds once the owner has answered, whatever was typed.
      void nextTick(() => {
        const editor = editors[index]
        if (!editor?.native) return
        editor.props.value = state.value.value[index] ?? ''
        host.update(editor, 'value', raw)
      })
      if (pasted) focus(Math.min(result.length, props.length - 1))
      else if (typed) focus(Math.min(index + 1, props.length - 1))
    }
    function key(index: number, event: KeyEvent) {
      if (event.mod || event.alt) return false
      const value = state.value.value
      if (event.key === 'Backspace') {
        if (index === 0 || value[index] || props.disabled || props.readonly) return false
        state.change(value.slice(0, index - 1) + value.slice(index))
        focus(index - 1)
        return true
      }
      const to = {
        ArrowLeft: index - 1,
        ArrowRight: Math.min(index + 1, last.value),
        Home: 0,
        End: last.value,
      }[event.key]
      if (to === undefined || to < 0 || to === index) return false
      focus(to)
      return true
    }
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled && active >= 0) host.backend.focus(null)
      },
    )
    expose({
      focus: () => {
        if (!props.disabled) focus(last.value)
      },
      blur: () => {
        if (active >= 0) host.backend.focus(null)
      },
    } satisfies InputHandle)
    return () => {
      const { colors, space } = theme.value
      const { target } = host.backend
      const value = state.value.value
      const text = props.error || props.helperText
      const outer = hostAttrs('MPinInput', { id: props.id }, attrs)
      const identifier = outer.identifier as string | undefined
      return h('view', { direction: 'column', align: 'start', gap: space.sm, ...outer }, [
        h('text', {
          text: props.label,
          ...typography(theme.value, target, 'caption', '600'),
          color: props.error ? colors.danger : colors.text,
          accessibilityHidden: true,
        }),
        h(
          'view',
          {
            ref: row,
            direction: 'row',
            gap: space.xs,
            maxWidth: props.length * 56,
            opacity: props.disabled ? 0.5 : 1,
          },
          Array.from({ length: props.length }, (_, index) => {
            const current = state.focused.value && state.position.value === index
            return h(
              'view',
              {
                key: index,
                direction: 'row',
                justify: 'center',
                align: 'center',
                width: 48,
                height: 52,
                shrink: 1,
                radius: resolveRadius(theme.value, 'md'),
                borderWidth: 2,
                borderColor: props.error ? colors.danger : current ? colors.primary : colors.border,
                backgroundColor: colors.surface,
              },
              [
                h('input', {
                  ref: (node: unknown) => {
                    editors[index] = (node as NativeNode | null) ?? undefined
                  },
                  identifier: identifier ? `${identifier}-${index + 1}` : undefined,
                  label: `${props.label} ${index + 1}/${props.length}`,
                  value: value[index] ?? '',
                  // Digits after the first empty one wait for it: Tab leaves the code there.
                  disabled: props.disabled || index > value.length || undefined,
                  readonly: props.readonly || undefined,
                  required: (props.required && index === 0) || undefined,
                  invalid: Boolean(props.error) || undefined,
                  contentType: index === 0 ? 'one-time-code' : undefined,
                  help: (index === 0 && text) || undefined,
                  fontSize: 24,
                  fontWeight: '600',
                  fontFamily: familyOf(theme.value, target),
                  color: colors.text,
                  width: 18,
                  onInput: (raw: string) => input(index, raw),
                  onKey: (event: KeyEvent) => key(index, event),
                  onFocus: () => {
                    clearTimeout(leaving)
                    active = index
                    state.position.value = index
                    if (!state.focused.value) {
                      state.focused.value = true
                      emit('focus')
                    }
                  },
                  onBlur: () => {
                    if (active === index) active = -1
                    // Moving from one digit to the next is not leaving the code.
                    clearTimeout(leaving)
                    leaving = setTimeout(() => {
                      if (active >= 0 || !state.focused.value) return
                      state.focused.value = false
                      emit('blur')
                    })
                  },
                }),
              ],
            )
          }),
        ),
        text
          ? h('text', {
              ref: message,
              text,
              ...typography(theme.value, target, 'caption'),
              color: props.error ? colors.danger : colors.muted,
              accessibilityHidden: true,
            })
          : null,
      ])
    }
  },
})
