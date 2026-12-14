import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import {
  defineComponent,
  h,
  nextTick,
  provide,
  ref,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import type { InputHandle } from '../input.js'
import { avatarSizes, type AvatarMember } from '../avatar.js'
import { avatarProps } from './props.js'
import { useMavisTheme } from './theme.js'
import { useComponentMoment, useRemovalLayout } from './component-motion.js'
import { useItemState } from './item-motion.js'
import { useMomentPresence } from './feedback-motion.js'
import { useSearchIcon } from './wayfinding-motion.js'
import { inputDecorationKey } from './input-decoration.js'
import { createMotionCell, useCollectionLayout, useSettled } from './collection-motion.js'
import { resolveSpace } from '../theme/resolve.js'

const editorProps = {
  id: String,
  label: { type: String, required: true as const },
  placeholder: String,
  disabled: Boolean,
}
export const searchBarProps = {
  ...editorProps,
  modelValue: { type: String, default: '' },
  clearLabel: { type: String, default: 'Clear search' },
  cancelLabel: { type: String, default: 'Cancel' },
  showCancel: Boolean,
  /** The host reports a search in progress: the search icon pulses and the bar is busy. */
  searching: Boolean,
}
export const tagInputProps = {
  ...editorProps,
  modelValue: { type: Array as PropType<readonly string[]>, default: () => [] },
  addLabel: { type: String, default: 'Add tag' },
  removeLabel: { type: String, default: 'Remove' },
  maxTags: Number,
}
export const avatarGroupProps = {
  id: String,
  members: { type: Array as PropType<readonly AvatarMember[]>, required: true as const },
  maxVisible: { type: Number, default: 4 },
  size: avatarProps.size,
}

export function createEditorControls(
  ui: {
    Row: Component
    Column: Component
    Input: Component
    Chip: Component
    Button: Component
    Avatar: Component
    Box: Component
    /** A plain `tag` element that hosts a private layout region. */
    Host?: Component
    /** The renderer's reduced-motion reading; TagInput skips its tag arrivals under it. */
    reduced?: MotionPreference
  },
  platform: 'web' | 'native',
) {
  const web = platform === 'web'
  const TagCell = createMotionCell(ui)
  const MSearchBar = defineComponent({
    name: 'MSearchBar',
    props: searchBarProps,
    emits: {
      'update:modelValue': (_v: string) => true,
      submit: (_v: string) => true,
      clear: () => true,
      cancel: () => true,
    },
    setup(props, { emit, expose }) {
      const editor = ref<InputHandle>()
      const focus = () => editor.value?.focus()
      const blur = () => editor.value?.blur()
      expose({ focus, blur })
      const icon = useSearchIcon(
        () => props.modelValue,
        () => props.searching,
      )
      // Clear and Cancel stay through their exit; while leaving they no longer act.
      const clear = useMomentPresence(() => Boolean(props.modelValue))
      const cancel = useMomentPresence(() => props.showCancel, { enter: 'arrive' })
      provide(inputDecorationKey, { icon, action: clear.surface })
      return () =>
        h(
          ui.Row,
          {
            gap: 'sm',
            // Cancel lines up with the field, not with the field and its label together.
            align: 'end',
            ...(web ? { 'aria-busy': props.searching || undefined } : {}),
          },
          {
            default: () => [
              h(ui.Input, {
                ref: editor,
                id: props.id,
                label: props.label,
                placeholder: props.placeholder,
                width: 0,
                grow: 1,
                modelValue: props.modelValue,
                disabled: props.disabled,
                icon: 'search',
                inputmode: 'search',
                returnKey: 'search',
                trailingAction: clear.present.value
                  ? { icon: 'x', label: props.clearLabel }
                  : undefined,
                'onUpdate:modelValue': (value: string) => {
                  if (!props.disabled) emit('update:modelValue', value)
                },
                onSubmit: (value: string) => {
                  if (!props.disabled) emit('submit', value)
                },
                onAction: () => {
                  if (props.disabled || !props.modelValue) return
                  emit('update:modelValue', '')
                  emit('clear')
                  void nextTick(focus)
                },
              }),
              cancel.present.value
                ? h(ui.Button, {
                    text: props.cancelLabel,
                    variant: 'ghost',
                    disabled: props.disabled,
                    motionSurface: cancel.surface,
                    onClick: () => {
                      if (!props.disabled && props.showCancel) {
                        blur()
                        emit('cancel')
                      }
                    },
                  })
                : null,
            ],
          },
        )
    },
  })
  const MTagInput = defineComponent({
    name: 'MTagInput',
    props: tagInputProps,
    emits: { 'update:modelValue': (_v: string[]) => true },
    setup(props, { emit, expose }) {
      const reduced = useReducedMotion(ui.reduced)
      const draft = ref('')
      const editor = ref<InputHandle>()
      let composing = false
      let editVersion = 0
      const { theme } = useMavisTheme()
      const settled = useSettled()
      const tagsMotion = useCollectionLayout(() => props.modelValue.map((tag) => tag.toLowerCase()))
      // A refused tag is answered where the user can see why: the existing tag shakes, or every
      // tag when the list is full. The editor itself holds focus and never moves.
      const refusals = ref<Record<string, number>>({})
      const full = ref(0)
      const known = new Set<string>()
      function refuse(key: string) {
        refusals.value = { ...refusals.value, [key]: (refusals.value[key] ?? 0) + 1 }
      }
      const focus = () => editor.value?.focus()
      expose({ focus, blur: () => editor.value?.blur() })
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
          if (!tag) continue
          if (seen.has(key)) {
            if (props.modelValue.some((existing) => existing.trim().toLowerCase() === key))
              refuse(key)
            continue
          }
          seen.add(key)
          if (result.length < (props.maxTags ?? Infinity)) result.push(tag)
          else remaining.push(tag)
        }
        if (remaining.length) full.value++
        const nextDraft = [...remaining, tail].filter(Boolean).join(', ')
        const version = ++editVersion
        // A native paste can add whole tags to an already-empty editor. Give the
        // controlled field the input echo before clearing it, even if the final draft is unchanged.
        if (fromEditor && nextDraft !== value) {
          draft.value = value
          void nextTick(() => {
            if (version === editVersion) draft.value = nextDraft
          })
        } else draft.value = nextDraft
        if (result.length !== props.modelValue.length) emit('update:modelValue', result)
      }
      function remove(index: number) {
        if (!props.disabled && index >= 0)
          emit(
            'update:modelValue',
            props.modelValue.filter((_, i) => i !== index),
          )
      }
      return () => {
        if (props.maxTags !== undefined && (!Number.isInteger(props.maxTags) || props.maxTags < 0))
          throw new RangeError('maxTags must be a nonnegative integer.')
        const webEvents = web
          ? {
              onCompositionstart: () => {
                composing = true
              },
              onCompositionend: (e: CompositionEvent) => {
                composing = false
                add((e.target as HTMLInputElement).value, false)
              },
              onKeydown: (e: KeyboardEvent) => {
                if (
                  e.key === 'Backspace' &&
                  !e.repeat &&
                  !composing &&
                  !e.isComposing &&
                  !draft.value &&
                  (e.target as HTMLElement).tagName === 'INPUT' &&
                  props.modelValue.length &&
                  !props.disabled
                ) {
                  e.preventDefault()
                  remove(props.modelValue.length - 1)
                }
              },
              onPaste: (e: ClipboardEvent) => {
                const field = e.target as HTMLInputElement
                const text = e.clipboardData?.getData('text/plain')
                if (
                  field.tagName !== 'INPUT' ||
                  !text ||
                  !/[,\r\n]/.test(text) ||
                  props.disabled ||
                  composing
                )
                  return
                e.preventDefault()
                add(
                  field.value.slice(0, field.selectionStart ?? 0) +
                    text +
                    field.value.slice(field.selectionEnd ?? field.value.length),
                  true,
                )
              },
            }
          : {}
        return h(
          ui.Column,
          { gap: 'sm', ...webEvents },
          {
            default: () => [
              h(ui.Input, {
                ref: editor,
                id: props.id,
                label: props.label,
                placeholder: props.placeholder,
                modelValue: draft.value,
                disabled: props.disabled,
                returnKey: 'done',
                trailingAction: draft.value.trim()
                  ? { icon: 'plus', label: props.addLabel }
                  : undefined,
                'onUpdate:modelValue': (text: string) => {
                  if (composing) {
                    editVersion++
                    draft.value = text
                  } else
                    add(
                      text,
                      !web && /[,\r\n]/.test(text) && text.length > draft.value.length + 1,
                      true,
                    )
                },
                onSubmit: (text: string) => add(text, true),
                onAction: () => {
                  add(draft.value, true)
                  void nextTick(focus)
                },
              }),
              h(
                ui.Row,
                {
                  wrap: true,
                  gap: 'xs',
                  motionRegion: tagsMotion,
                  // Kept mounted so the last tag can leave as well; empty, it takes no room.
                  ...(props.modelValue.length
                    ? {}
                    : web
                      ? { style: { marginTop: `-${resolveSpace(theme.value, 'sm')}px` } }
                      : { marginTop: -resolveSpace(theme.value, 'sm') }),
                },
                {
                  default: () => {
                    const arrives = settled.value && !reduced()
                    let order = 0
                    const present = new Set<string>()
                    const cells = props.modelValue.map((tag, i) => {
                      const key = tag.trim().toLowerCase()
                      present.add(key)
                      const fresh = !known.has(key)
                      known.add(key)
                      return h(
                        TagCell,
                        {
                          key: tag,
                          appear: fresh && arrives ? 'pop' : false,
                          index: fresh && arrives ? order++ : 0,
                          signal: (refusals.value[key] ?? 0) + full.value,
                        },
                        () =>
                          h(ui.Chip, {
                            label: tag,
                            removable: true,
                            removeLabel: props.removeLabel + ' ' + tag,
                            disabled: props.disabled,
                            onRemove: () => remove(i),
                          }),
                      )
                    })
                    for (const key of [...known]) if (!present.has(key)) known.delete(key)
                    return cells
                  },
                },
              ),
            ],
          },
        )
      }
    },
  })
  const AvatarCell = defineComponent({
    name: 'MAvatarGroupCell',
    props: {
      size: { type: Number, required: true as const },
      offset: { type: Number, required: true as const },
      fan: { type: Number, required: true as const },
      extra: { type: Number, default: 0 },
    },
    setup(props, { slots }) {
      const { theme } = useMavisTheme()
      const spread = useItemState(() => ({ x: props.fan }))
      const count = useComponentMoment(
        () => props.extra,
        (value, previous) => (previous !== undefined && value !== previous ? 'bump' : false),
      )
      return () => {
        const { size } = props
        const colors = theme.value.colors
        const ring = web
          ? { boxShadow: '0 0 0 2px ' + colors.surface }
          : { borderWidth: 2, borderColor: colors.surface, backgroundColor: colors.surface }
        // The place in the stack moves with the group's layout; the avatar inside fans out.
        return h(
          ui.Box,
          {
            width: size,
            height: size,
            ...(web
              ? { style: { position: 'absolute', left: props.offset + 'px', top: 0 } }
              : { left: props.offset, top: 0 }),
          },
          () =>
            h(
              ui.Box,
              {
                width: size,
                height: size,
                radius: 'full',
                motionSurface: spread,
                ...(web ? { style: ring } : { clipToBounds: true, style: ring }),
              },
              () =>
                props.extra
                  ? h(
                      ui.Box,
                      {
                        width: web ? size : size - 4,
                        height: web ? size : size - 4,
                        radius: 'full',
                        backgroundColor: colors.primary,
                        motionSurface: count.surface,
                        ...(web
                          ? {
                              style: {
                                placeItems: 'center',
                                fontSize: Math.round(size * 0.32) + 'px',
                                fontWeight: '600',
                                color: colors.onPrimary,
                              },
                            }
                          : {}),
                      },
                      () =>
                        web
                          ? '+' + props.extra
                          : h('Label', {
                              text: '+' + props.extra,
                              textAlignment: 'center',
                              verticalTextAlignment: 'middle',
                              style: {
                                fontSize: Math.round(size * 0.32),
                                fontWeight: '600',
                                color: colors.onPrimary,
                              },
                            }),
                    )
                  : slots.default?.(),
            ),
        )
      }
    },
  })
  const MAvatarGroup = defineComponent({
    name: 'MAvatarGroup',
    props: avatarGroupProps,
    setup(props) {
      const fanned = ref(false)
      const cellKeys = () => {
        const visible = props.members.slice(0, props.maxVisible).map((p) => 'member:' + p.id)
        return props.members.length > visible.length ? [...visible, 'overflow'] : visible
      }
      // Members slide along the stack as it changes; one that joins fades in, one that leaves
      // fades out where it sat.
      const layout = useRemovalLayout(cellKeys, { enter: true })
      const pointer = web
        ? {
            onPointerenter: (event: PointerEvent) => {
              if (event.pointerType !== 'touch') fanned.value = true
            },
            onPointerleave: () => {
              fanned.value = false
            },
          }
        : {}
      return () => {
        if (!Number.isInteger(props.maxVisible) || props.maxVisible < 1)
          throw new RangeError('maxVisible must be a positive integer.')
        const seen = new Set<string>()
        for (const person of props.members) {
          if (!person.id || seen.has(person.id))
            throw new TypeError('Avatar members require unique ids.')
          seen.add(person.id)
        }
        const visible = props.members.slice(0, props.maxVisible)
        const extra = props.members.length - visible.length
        const size = avatarSizes[props.size]
        const stride = Math.ceil(size * 0.82)
        const count = visible.length + Number(extra > 0)
        const width = count ? size + (count - 1) * stride : 0
        // A hovered stack opens its overlap from the middle, so it never grows on one side.
        const gap = Math.max(4, Math.min(10, (size - stride) * 0.7))
        const fan = (index: number) => (fanned.value ? (index - (count - 1) / 2) * gap : 0)
        const cells = visible.map((person, i) =>
          h(AvatarCell, { key: 'member:' + person.id, size, offset: i * stride, fan: fan(i) }, () =>
            h(ui.Avatar, { name: person.name, src: person.src, size: props.size }),
          ),
        )
        if (extra)
          cells.push(
            h(AvatarCell, {
              key: 'overflow',
              size,
              offset: visible.length * stride,
              fan: fan(visible.length),
              extra,
            }),
          )
        return h(
          (ui.Host ?? (web ? 'span' : 'AbsoluteLayout')) as string,
          {
            ...(ui.Host ? { tag: web ? 'span' : 'AbsoluteLayout', motionRegion: layout } : {}),
            id: props.id,
            ...(web
              ? {
                  class: 'm-avatar-group',
                  ...pointer,
                  style: {
                    position: 'relative',
                    display: 'inline-block',
                    width: width + 'px',
                    height: size + 'px',
                    alignSelf: 'flex-start',
                  },
                }
              : { width, height: size, horizontalAlignment: 'left' }),
          },
          cells,
        )
      }
    },
  })
  return { MTagInput, MSearchBar, MAvatarGroup }
}
