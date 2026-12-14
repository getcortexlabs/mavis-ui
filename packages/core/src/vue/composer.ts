import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import {
  computed,
  defineComponent,
  h,
  inject,
  type InjectionKey,
  markRaw,
  mergeProps,
  onScopeDispose,
  ref,
  watch,
  type Component,
} from '@vue/runtime-core'
import { createMotionSurface } from '../experimental.js'
import type { ComposerMessage } from '../screen-components.js'
import { composerProps } from './screen-component-props.js'
import { useComponentMoment } from './component-motion.js'
import { createMotionCell, useCollectionLayout, useSettled } from './collection-motion.js'
import { useMavisTheme } from './theme.js'
import { resolveSpace } from '../theme/resolve.js'

import { useCachedActivity } from './cached-activity.js'

/** Whether the enclosing layout already fits the software keyboard. */
export const keyboardViewportOwner: InjectionKey<() => boolean> = Symbol('mavis-keyboard-viewport')

export function createComposer(
  ui: {
    Box: Component
    Card: Component
    Row: Component
    Column: Component
    Input: Component
    Button: Component
    Chip: Component
    Text: Component
    /** The renderer's reduced-motion reading; attachments skip their arrival under it. */
    reduced?: MotionPreference
  },
  platform: 'web' | 'native',
) {
  const AttachmentCell = createMotionCell(ui)
  return defineComponent({
    name: 'MComposer',
    inheritAttrs: false,
    props: composerProps,
    emits: {
      'update:modelValue': (_v: string) => true,
      'update:attachments': (_v: unknown[]) => true,
      submit: (_message: ComposerMessage) => true,
      attach: () => true,
      focus: () => true,
      blur: () => true,
    },
    setup(props, { attrs, emit, expose, slots }) {
      const reduced = useReducedMotion(ui.reduced)
      const editor = ref<{ focus(): void; blur(): void }>()
      const surface = markRaw(createMotionSurface())
      const { theme } = useMavisTheme()
      const layout = useCollectionLayout(() => props.attachments.map((a) => a.id))
      const settled = useSettled()
      const known = new Set<string>()
      const sent = ref(0),
        refused = ref(0)
      const blocked = computed(() => props.disabled || props.readonly || props.loading)
      const canSend = computed(
        () => !blocked.value && Boolean(props.modelValue.trim() || props.attachments.length),
      )
      // The send button only lifts when it turns ready: it was disabled, so it cannot hold focus.
      const send = useComponentMoment(
        () => [canSend.value, refused.value] as const,
        ([ready, refusals], previous) =>
          !previous
            ? false
            : refusals !== previous[1]
              ? 'shake'
              : ready && !previous[0]
                ? 'bump'
                : false,
      )
      // A decorative ring behind the button answers a sent message; the button itself stays put.
      const wake = useComponentMoment(sent, 'ripple')
      const remaining = computed(() =>
        props.counter && props.maxLength !== undefined
          ? Math.max(0, props.maxLength - props.modelValue.length)
          : undefined,
      )
      const counter = useComponentMoment(
        () => remaining.value,
        (left, previous) => {
          if (left === undefined || previous === undefined || props.maxLength === undefined)
            return false
          const near = Math.max(1, Math.ceil(props.maxLength * 0.1))
          if (left === 0 && previous > 0) return 'shake'
          return left <= near && previous > near ? 'bump' : false
        },
      )
      const active = useCachedActivity()
      const viewportOwned = inject(keyboardViewportOwner, () => false)
      onScopeDispose(
        surface.use(() =>
          watch(
            () => [props.followKeyboard, props.keyboardOffset, viewportOwned(), active.value],
            (_, __, cleanup) => {
              if (props.followKeyboard && active.value && !viewportOwned()) {
                const follow = surface.followKeyboard({ offset: props.keyboardOffset })
                cleanup(() => follow.dispose())
              }
            },
            { immediate: true, flush: 'post' },
          ),
        ),
      )
      const submit = (fromShortcut = false) => {
        if (canSend.value) {
          sent.value++
          emit('submit', {
            text: props.modelValue,
            attachments: props.attachments.map((a) => ({ ...a })),
          })
        } else if (fromShortcut && !blocked.value) refused.value++
      }
      expose({ focus: () => editor.value?.focus(), blur: () => editor.value?.blur() })
      return () => {
        const ids = new Set(props.attachments.map((a) => a.id))
        if (ids.size !== props.attachments.length)
          throw new TypeError('Composer attachments require unique ids.')
        return h(
          ui.Box,
          mergeProps(attrs, {
            motionSurface: surface,
            ...(platform === 'web'
              ? {
                  class: 'm-composer',
                  role: 'group',
                  'aria-label': props.label,
                  onKeydown: (e: KeyboardEvent) => {
                    if (
                      props.shortcut &&
                      e.key === 'Enter' &&
                      (e.ctrlKey || e.metaKey) &&
                      !e.isComposing &&
                      e.keyCode !== 229 &&
                      !e.defaultPrevented
                    ) {
                      e.preventDefault()
                      submit(true)
                    }
                  },
                }
              : {}),
          }),
          {
            default: () =>
              h(
                ui.Card,
                { padding: 'md', gap: 'sm' },
                {
                  default: () => [
                    h(ui.Input, {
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
                    h(
                      ui.Row,
                      {
                        gap: 'xs',
                        wrap: true,
                        motionRegion: layout,
                        // Kept mounted so the last attachment can leave too; empty, it takes no room.
                        ...(props.attachments.length
                          ? {}
                          : platform === 'web'
                            ? { style: { marginTop: `-${resolveSpace(theme.value, 'sm')}px` } }
                            : { marginTop: -resolveSpace(theme.value, 'sm') }),
                      },
                      {
                        default: () => {
                          const arrives = settled.value && !reduced()
                          let order = 0
                          const present = new Set<string>()
                          const cells = props.attachments.map((a) => {
                            present.add(a.id)
                            const fresh = !known.has(a.id)
                            known.add(a.id)
                            return h(
                              AttachmentCell,
                              {
                                key: a.id,
                                appear: fresh && arrives ? 'pop' : false,
                                index: fresh && arrives ? order++ : 0,
                              },
                              () =>
                                h(ui.Chip, {
                                  label: a.name,
                                  removable: true,
                                  removeLabel: `${props.removeLabel}: ${a.name}`,
                                  disabled: blocked.value,
                                  onRemove: () => {
                                    if (!blocked.value)
                                      emit(
                                        'update:attachments',
                                        props.attachments.filter((item) => item.id !== a.id),
                                      )
                                  },
                                }),
                            )
                          })
                          for (const id of [...known]) if (!present.has(id)) known.delete(id)
                          return cells
                        },
                      },
                    ),
                    slots.default?.(),
                    h(
                      ui.Row,
                      { gap: 'sm', align: 'center', justify: 'between', wrap: true },
                      {
                        default: () => [
                          props.attachable
                            ? h(ui.Button, {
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
                          remaining.value !== undefined
                            ? h(ui.Text, {
                                motionSurface: counter.surface,
                                text: String(remaining.value),
                                variant: 'caption',
                                tone:
                                  remaining.value === 0
                                    ? 'danger'
                                    : remaining.value <=
                                        Math.max(1, Math.ceil((props.maxLength ?? 0) * 0.1))
                                      ? 'warning'
                                      : 'muted',
                                grow: 1,
                                align: 'right',
                                accessibilityLabel: `${remaining.value} ${props.counterLabel}`,
                                ...(platform === 'web'
                                  ? { role: 'img', 'data-composer-counter': '' }
                                  : {}),
                              })
                            : null,
                          h(
                            ui.Box,
                            { motionSurface: send.surface },
                            {
                              default: () => [
                                h(ui.Box, {
                                  motionSurface: wake.surface,
                                  radius: theme.value.components.button.radius,
                                  backgroundColor: theme.value.colors.primary,
                                  accessibilityHidden: true,
                                  ...(platform === 'web'
                                    ? {
                                        'aria-hidden': 'true',
                                        class: 'm-composer-wake',
                                      }
                                    : { opacity: 0, isUserInteractionEnabled: false }),
                                }),
                                h(ui.Button, {
                                  text: props.sendLabel,
                                  icon: 'arrow-up',
                                  size: 'sm',
                                  disabled: !canSend.value && !props.loading,
                                  loading: props.loading,
                                  loadingText: props.sendingLabel,
                                  onClick: () => submit(),
                                }),
                              ],
                            },
                          ),
                        ],
                      },
                    ),
                  ],
                },
              ),
          },
        )
      }
    },
  })
}
