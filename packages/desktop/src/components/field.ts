import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type PropType,
  type VNode,
} from 'vue'
import {
  resolveDimension,
  resolveRadius,
  type IconName,
  type MavisTheme,
} from '@getcortexlabs/mavis-core'
import { fieldMessageProps, useFieldMessage, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DesktopHost } from '../host.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { familyOf, typography, type DesktopTarget } from '../style.js'
import { MIcon, MText } from './text.js'

/** A width of the contract as a host length: auto leaves it to the layout. */
export function widthOf(value: unknown) {
  const resolved = resolveDimension(value as Parameters<typeof resolveDimension>[0])
  return resolved === 'auto' ? undefined : (resolved as number | `${number}%` | undefined)
}

/** The bordered box of a field, as MInput draws it. */
export function fieldBox(
  theme: MavisTheme,
  state: { focused?: boolean; error?: boolean; readonly?: boolean; multiline?: boolean },
) {
  const { colors } = theme
  const tokens = theme.components.input
  return {
    direction: 'row' as const,
    align: state.multiline ? ('start' as const) : ('center' as const),
    gap: 8,
    paddingX: tokens.paddingX,
    paddingY: tokens.paddingY,
    backgroundColor: state.readonly ? colors.elevated : colors.surface,
    borderWidth: state.focused || state.error ? 2 : 1,
    borderColor: state.error ? colors.danger : state.focused ? colors.primary : colors.border,
    radius: resolveRadius(theme, tokens.radius),
  }
}

/** The type of what a field shows: its editor, or the value a trigger reads out. */
export function fieldFont(theme: MavisTheme, target: DesktopTarget) {
  const tokens = theme.components.input
  return {
    fontSize: tokens.fontSize ?? theme.typography.body.fontSize,
    fontWeight: tokens.fontWeight,
    fontFamily: familyOf(theme, target, tokens.fontFamily),
    lineHeight: tokens.lineHeight,
  }
}

export function fieldLabel(theme: MavisTheme, target: DesktopTarget, text: string, error = false) {
  return h('text', {
    text,
    ...typography(theme, target, 'caption', '600'),
    color: error ? theme.colors.danger : theme.colors.text,
    accessibilityHidden: true,
  })
}

/**
 * A field's helper, error or description. A changed text crosses into the next and a message that
 * goes fades before its space closes. The desktop does not ease height: the space opens and closes
 * with the layout, as for MReveal. A leaving copy is never read, so the new text is, at once.
 */
export const FieldMessage = defineComponent({
  name: 'MavisFieldMessage',
  inheritAttrs: false,
  props: { ...fieldMessageProps, accessibilityHidden: Boolean },
  setup(props) {
    const copies = useFieldMessage(props)
    return () => {
      if (!copies.value.length) return null
      const live = copies.value.some((copy) => !copy.leaving)
      return h(
        'view',
        { direction: 'column', align: 'stretch' },
        copies.value.map((copy) =>
          h(MText, {
            key: copy.key,
            text: copy.value.text,
            variant: props.variant,
            tone: copy.value.tone,
            motionSurface: copy.surface,
            accessibilityHidden: props.accessibilityHidden || copy.leaving || undefined,
            // Over the next message it takes no room; alone, it keeps its place until it has gone.
            native: copy.leaving && live ? { absolute: true } : undefined,
          }),
        ),
      )
    }
  },
})

/** The message under a field: the field itself carries the text as its help. */
export function fieldMessage(text: string | undefined, error = false) {
  return h(FieldMessage, {
    text: text ?? '',
    tone: error ? 'danger' : 'muted',
    accessibilityHidden: true,
  })
}

/** The surface a list opens on, above the screen. */
export function listSurface(theme: MavisTheme, children: (VNode | null)[]) {
  return h(
    'view',
    {
      direction: 'column',
      align: 'stretch',
      gap: 6,
      paddingX: 6,
      paddingY: 6,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      radius: resolveRadius(theme, 'md'),
      shadow: shadowOf(theme),
    },
    children,
  )
}

function shadowOf(theme: MavisTheme) {
  const shadow = theme.elevation.md
  if (!shadow || (!shadow.blur && !shadow.x && !shadow.y && !shadow.spread)) return undefined
  return `${shadow.x} ${shadow.y} ${shadow.blur} ${shadow.spread} ${shadow.color}`
}

export type MarkKind = 'check' | 'box' | 'none'

/** The mark beside an option: a check for one choice, a box for several. */
export function mark(theme: MavisTheme, kind: MarkKind, on: boolean, disabled = false) {
  const { colors } = theme
  if (kind === 'none') return null
  if (kind === 'check')
    return on
      ? h(MIcon, { name: 'check', size: 16, tone: 'primary' })
      : h('view', { width: 16, height: 16, shrink: 0 })
  return h(
    'view',
    {
      layout: 'layers',
      width: 18,
      height: 18,
      shrink: 0,
      radius: 4,
      borderWidth: on ? 0 : 1.5,
      borderColor: disabled ? colors.border : colors.muted,
      backgroundColor: on ? colors.primary : colors.surface,
      accessibilityHidden: true,
    },
    on
      ? [
          h(MIcon, {
            name: 'check',
            size: 14,
            tone: 'onPrimary',
            native: { alignSelf: 'center', justifySelf: 'center' },
          }),
        ]
      : [],
  )
}

/** A row of a list of options. Its node is reported to `track` for the keyboard. */
export function optionRow(
  theme: MavisTheme,
  target: DesktopTarget,
  options: {
    key: string
    label: string
    helperText?: string
    selected: boolean
    active: boolean
    disabled: boolean
    mark: MarkKind
    role: string
    focusable?: boolean
    depth?: number
    leading?: VNode | null
    track: (key: string, node: NativeNode | null) => void
    onPress: () => void
  },
) {
  const { colors } = theme
  const font = fieldFont(theme, target)
  return h(
    'press',
    {
      key: options.key,
      ref: (node: unknown) => options.track(options.key, (node as NativeNode | null) ?? null),
      direction: 'row',
      align: 'center',
      gap: 8,
      paddingX: 10,
      paddingY: 7,
      paddingLeft: 10 + (options.depth ?? 0) * 16,
      minHeight: 32,
      radius: resolveRadius(theme, 'sm'),
      backgroundColor: options.active ? colors.primarySoft : undefined,
      opacity: options.disabled ? 0.45 : 1,
      disabled: options.disabled || undefined,
      focusable: options.focusable === false ? false : undefined,
      focusColor: colors.primary,
      role: options.role,
      state: options.selected ? 'checked' : 'unchecked',
      label: options.label,
      onPress: options.onPress,
    },
    [
      options.leading ?? null,
      mark(theme, options.mark, options.selected, options.disabled),
      h('view', { direction: 'column', gap: 2, width: 0, grow: 1 }, [
        h('text', {
          text: options.label,
          ...font,
          fontWeight: options.selected ? '600' : font.fontWeight,
          color: colors.text,
          accessibilityHidden: true,
        }),
        options.helperText
          ? h('text', {
              text: options.helperText,
              ...typography(theme, target, 'caption'),
              color: colors.muted,
              accessibilityHidden: true,
            })
          : null,
      ]),
    ],
  )
}

/** A value shown as a small pill, with a button that removes it. */
export function tagChip(
  theme: MavisTheme,
  target: DesktopTarget,
  options: {
    key: string
    text: string
    removeLabel: string
    disabled: boolean
    onRemove: () => void
  },
) {
  const { colors } = theme
  return h(
    'view',
    {
      key: options.key,
      direction: 'row',
      align: 'center',
      gap: 4,
      paddingLeft: 10,
      paddingRight: 4,
      paddingY: 3,
      radius: 999,
      backgroundColor: colors.primarySoft,
      opacity: options.disabled ? 0.45 : 1,
    },
    [
      h('text', {
        text: options.text,
        ...typography(theme, target, 'caption', '600'),
        color: colors.text,
        maxLines: 1,
        shrink: 1,
      }),
      h(
        'press',
        {
          direction: 'row',
          justify: 'center',
          align: 'center',
          width: 22,
          height: 22,
          radius: 11,
          shrink: 0,
          disabled: options.disabled || undefined,
          role: 'button',
          label: options.removeLabel,
          focusColor: colors.primary,
          onPress: options.onRemove,
        },
        [h(MIcon, { name: 'x', size: 14, tone: 'muted' })],
      ),
    ],
  )
}

/** The next key of a list for an arrow, Home or End; the list wraps around. */
export function stepKey(keys: readonly string[], current: string | undefined, key: string) {
  if (!keys.length) return undefined
  const index = current === undefined ? -1 : keys.indexOf(current)
  if (key === 'ArrowDown') return keys[index < 0 ? 0 : (index + 1) % keys.length]
  if (key === 'ArrowUp')
    return keys[index < 0 ? keys.length - 1 : index ? index - 1 : keys.length - 1]
  if (key === 'Home') return keys[0]
  if (key === 'End') return keys.at(-1)
  return undefined
}

/** Letters typed quickly name an option by the start of its label. */
export function createTypeahead() {
  let search = ''
  let at = 0
  return (
    entries: readonly { key: string; label: string }[],
    current: string | undefined,
    char: string,
  ) => {
    const now = Date.now()
    search = now - at < 700 ? search + char : char
    at = now
    const query = (
      [...search].every((letter) => letter === search[0]) ? search[0]! : search
    ).toLocaleLowerCase()
    const index = entries.findIndex((entry) => entry.key === current)
    const ordered = [...entries.slice(index + 1), ...entries.slice(0, index + 1)]
    return ordered.find((entry) => entry.label.toLocaleLowerCase().startsWith(query))?.key
  }
}

/** A printable character, as a key reports it: type-ahead reads these. */
export const printable = (event: KeyEvent) =>
  event.key.length === 1 && event.key !== ' ' && !event.mod && !event.alt

/** Whether a node is inside another one, or is it. */
export function within(
  node: NativeNode | null | undefined,
  ancestor: NativeNode | null | undefined,
) {
  for (let current = node; current && ancestor; current = current.parent)
    if (current === ancestor) return true
  return false
}

/** The first node of a subtree that matches. */
export function descendant(
  node: NativeNode | null | undefined,
  match: (node: NativeNode) => boolean,
): NativeNode | undefined {
  if (!node) return undefined
  if (match(node)) return node
  for (const child of node.children) {
    const found = descendant(child, match)
    if (found) return found
  }
  return undefined
}

/** Scrolls a list so that the row holding a node is in view. */
export function reveal(
  host: DesktopHost,
  scroller: NativeNode | undefined,
  node: NativeNode | undefined,
) {
  let row = node
  while (row?.parent && row.parent !== scroller) row = row.parent
  if (!scroller?.frame || !row?.frame || row.parent !== scroller || !scroller.native) return
  const offset = host.backend.scrollOffset(scroller)
  const top = row.frame.y
  const bottom = top + row.frame.height
  const height = scroller.frame.height
  if (top < offset.y) host.backend.scrollTo(scroller, 0, top)
  else if (bottom > offset.y + height) host.backend.scrollTo(scroller, 0, bottom - height)
}

/**
 * The height of a list that scrolls once its rows are taller than a limit. The rows are measured
 * by the layout, so the limit applies from the layout after they appear.
 */
export function useListHeight() {
  const host = useDesktopHost()
  const scroller = shallowRef<NativeNode>()
  const height = ref<number>()
  let limit = Infinity
  let stop: (() => void) | undefined
  let settled: (() => void) | undefined
  const measure = () => {
    const content = scroller.value?.contentSize?.height
    if (content === undefined) return
    const next = content > limit + 0.5 ? limit : undefined
    if (next !== height.value) height.value = next
    else if (settled) {
      const callback = settled
      settled = undefined
      callback()
    }
  }
  onMounted(() => {
    stop = host.onLayout(measure)
  })
  onBeforeUnmount(() => stop?.())
  return {
    scroller,
    height,
    /** Runs once the list has the height it keeps, after the layouts that measure it. */
    whenSettled(callback: () => void) {
      settled = callback
    },
    /** Sets the limit for the next layout and returns the height to give the list now. */
    limit(value: number) {
      limit = Math.max(80, value)
      return height.value === undefined ? undefined : Math.min(height.value, limit)
    },
  }
}

/**
 * The editor of a field drawn as MInput draws it, for the fields of this family that need the
 * keys an editor does not type (arrows, Enter, Backspace) or something beside the editor.
 */
export const FieldEditor = defineComponent({
  name: 'MavisFieldEditor',
  props: {
    label: { type: String, required: true },
    /** The name the editor reads out when it is not the caption. */
    spoken: String,
    /** False keeps the caption above the field off: the field is named another way. */
    caption: { type: Boolean, default: true },
    identifier: String,
    value: { type: String, default: '' },
    placeholder: String,
    helperText: String,
    error: String,
    disabled: Boolean,
    readonly: Boolean,
    icon: String as PropType<IconName>,
    busy: Boolean,
    width: [Number, String] as PropType<number | `${number}%`>,
    grow: Number,
    shrink: Number,
    onInput: Function as PropType<(value: string) => void>,
    onSubmit: Function as PropType<(value: string) => void>,
    onKey: Function as PropType<(event: KeyEvent) => boolean | void>,
    onFocus: Function as PropType<() => void>,
    onBlur: Function as PropType<() => void>,
  },
  setup(props, { slots, expose }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const editor = useNode()
    const box = useNode()
    const focused = ref(false)
    expose({
      get editor() {
        return editor.value
      },
      get box() {
        return box.value
      },
      focus: () => host.backend.focus(editor.value ?? null),
      blur: () => {
        if (focused.value) host.backend.focus(null)
      },
    })
    return () => {
      const target = host.backend.target
      const { colors } = theme.value
      const error = Boolean(props.error)
      const message = props.error || props.helperText
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 6,
          width: props.width,
          grow: props.grow,
          shrink: props.shrink,
          opacity: props.disabled ? 0.45 : 1,
        },
        [
          props.caption ? fieldLabel(theme.value, target, props.label, error) : null,
          h(
            'view',
            {
              ref: box,
              ...fieldBox(theme.value, { focused: focused.value, error, readonly: props.readonly }),
            },
            [
              props.busy
                ? h('spinner', { size: 16, color: colors.primary, shrink: 0 })
                : props.icon
                  ? h(MIcon, { name: props.icon, tone: 'muted' })
                  : null,
              h('input', {
                ref: editor,
                identifier: props.identifier,
                label: props.spoken ?? props.label,
                value: props.value,
                placeholder: props.placeholder,
                readonly: props.readonly || undefined,
                disabled: props.disabled || undefined,
                invalid: error || undefined,
                help: message || undefined,
                ...fieldFont(theme.value, target),
                color: colors.text,
                placeholderColor: colors.muted,
                width: 0,
                grow: 1,
                onInput: (value: string) => props.onInput?.(value),
                onSubmit: (value: string) => props.onSubmit?.(value),
                onKey: (event: KeyEvent) => props.onKey?.(event) ?? false,
                onFocus: () => {
                  focused.value = true
                  props.onFocus?.()
                },
                onBlur: () => {
                  focused.value = false
                  props.onBlur?.()
                },
              }),
              slots.trailing?.(),
            ],
          ),
          fieldMessage(message, error),
        ],
      )
    }
  },
})

/** A small round button inside a field: clear, add. */
export function fieldAction(
  theme: MavisTheme,
  options: {
    icon: IconName
    label: string
    disabled?: boolean
    focusable?: boolean
    onPress: () => void
  },
) {
  return h(
    'press',
    {
      direction: 'row',
      justify: 'center',
      align: 'center',
      width: 28,
      height: 28,
      radius: 14,
      shrink: 0,
      disabled: options.disabled || undefined,
      focusable: options.focusable === false ? false : undefined,
      role: 'button',
      label: options.label,
      focusColor: theme.colors.primary,
      onPress: options.onPress,
    },
    [h(MIcon, { name: options.icon, tone: 'muted' })],
  )
}

export interface OptionEntry {
  key: string
  label: string
}

/**
 * The keyboard of a list that opens beside a field. A focused row takes the arrows, Home, End,
 * Enter, Space and letters typed ahead; an editor above the list takes the arrows and Enter
 * through `editorKey` and keeps its caret keys. `active` is the row the keyboard is on.
 */
export function useOptionKeys(config: {
  open: () => boolean
  entries: () => readonly OptionEntry[]
  choose: (key: string) => void
  /** Keys a focused row takes besides the common ones, such as a tree's Left and Right. */
  extra?: (event: KeyEvent, key: string) => boolean
}) {
  const host = useDesktopHost()
  const active = ref<string>()
  const rows = new Map<string, NativeNode>()
  const list = useListHeight()
  const typeahead = createTypeahead()
  let stop: (() => void) | undefined
  const focusedRow = () => {
    const focused = host.backend.focused()
    for (const [key, node] of rows) if (node === focused) return key
    return undefined
  }
  function move(key: string | undefined, focus: boolean) {
    if (key === undefined) return
    active.value = key
    const node = rows.get(key)
    if (focus && node) host.backend.focus(node)
    reveal(host, list.scroller.value, node)
  }
  function rowKey(event: KeyEvent) {
    const key = focusedRow()
    if (key === undefined || event.mod || event.alt) return false
    active.value = key
    if (event.key === 'Enter' || event.key === ' ') {
      config.choose(key)
      return true
    }
    if (config.extra?.(event, key)) return true
    const keys = config.entries().map((entry) => entry.key)
    const next = stepKey(keys, key, event.key)
    if (next !== undefined) {
      move(next, true)
      return true
    }
    if (printable(event)) {
      move(typeahead(config.entries(), key, event.key), true)
      return true
    }
    return false
  }
  watch(
    config.open,
    (open) => {
      stop?.()
      stop = open ? host.onKey(rowKey) : undefined
      // A list that opens on a choice far down shows it.
      if (open)
        list.whenSettled(() =>
          reveal(
            host,
            list.scroller.value,
            active.value === undefined ? undefined : rows.get(active.value),
          ),
        )
    },
    { immediate: true },
  )
  onBeforeUnmount(() => stop?.())
  return {
    active,
    rows,
    list,
    move,
    track(key: string, node: NativeNode | null) {
      if (node) rows.set(key, node)
      else rows.delete(key)
    },
    /** Puts the keyboard on a row, or on the first one when it is not in the list any more. */
    settle(preferred?: string) {
      const keys = config.entries().map((entry) => entry.key)
      if (preferred !== undefined && keys.includes(preferred)) active.value = preferred
      else if (active.value === undefined || !keys.includes(active.value)) active.value = keys[0]
    },
    /** The keys an editor above the list does not type. */
    editorKey(event: KeyEvent) {
      if (event.mod || event.alt) return false
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const keys = config.entries().map((entry) => entry.key)
        move(stepKey(keys, active.value, event.key), false)
        return true
      }
      if (event.key === 'Enter') {
        if (active.value !== undefined) config.choose(active.value)
        return true
      }
      return false
    },
    node: (key: string | undefined) => (key === undefined ? undefined : rows.get(key)),
  }
}
