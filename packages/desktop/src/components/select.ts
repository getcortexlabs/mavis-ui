import { useDesktopRemoval } from './collection-motion.js'
import { computed, defineComponent, h, nextTick, ref, watch, type ShallowRef } from 'vue'
import {
  canChoose,
  choiceKey,
  nonNegative,
  toggleMultiSelection,
  toggleTreeSelection,
  treeSelectRows,
  validateChoices,
  validateMultiSelection,
  visibleTreeSelection,
  type ChoiceOption,
  type ChoiceValue,
  type MavisTheme,
} from '@getcortexlabs/mavis-core'
import {
  multiSelectProps,
  selectEmits,
  selectProps,
  treeSelectProps,
  useButtonAction,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs, type DesktopTarget } from '../style.js'
import { Anchored } from './anchored.js'
import { MButton } from './actions.js'
import { MIcon } from './text.js'
import {
  FieldEditor,
  fieldBox,
  fieldFont,
  fieldLabel,
  fieldMessage,
  listSurface,
  optionRow,
  tagChip,
  useOptionKeys,
  widthOf,
} from './field.js'

/** The field that opens a list: the value it reads out and a chevron. */
function trigger(
  theme: MavisTheme,
  target: DesktopTarget,
  options: {
    node: ShallowRef<NativeNode | undefined>
    identifier?: string
    label: string
    text: string
    /** What the field reads out when the text it shows is a summary. */
    spoken?: string
    empty: boolean
    open: boolean
    error: boolean
    disabled: boolean
    onPress: () => void
  },
) {
  const { colors } = theme
  return h(
    'press',
    {
      ref: options.node,
      identifier: options.identifier,
      ...fieldBox(theme, { focused: options.open, error: options.error }),
      focusColor: colors.primary,
      disabled: options.disabled || undefined,
      role: 'button',
      label: `${options.label}: ${options.spoken ?? options.text}`,
      onPress: options.onPress,
      // The arrows, Enter and Space open the list from the field.
      onKey: (event: KeyEvent) => {
        if (event.mod || event.alt) return false
        if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) return false
        options.onPress()
        return true
      },
    },
    [
      h('text', {
        text: options.text,
        ...fieldFont(theme, target),
        color: options.empty ? colors.muted : colors.text,
        maxLines: 1,
        width: 0,
        grow: 1,
        accessibilityHidden: true,
      }),
      h(MIcon, {
        name: options.open ? 'chevron-up' : 'chevron-down',
        tone: options.open ? 'primary' : 'muted',
      }),
    ],
  )
}

/** The root of a field and the identifier its control takes. */
function rootOf(
  name: string,
  accessibilityHidden: boolean | undefined,
  attrs: Record<string, unknown>,
  id?: string,
) {
  const outer = hostAttrs(name, { accessibilityHidden }, attrs)
  const identifier = (outer.identifier as string | undefined) ?? id
  delete outer.identifier
  return { outer, identifier }
}

/** How tall a list may grow in the room the window leaves it. */
const listLimit = (available: { height: number }, reserved: number) =>
  Math.min(320, available.height - reserved)

export const MSelect = defineComponent({
  name: 'MSelect',
  inheritAttrs: false,
  props: selectProps,
  emits: selectEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const host = useDesktopHost()
    const field = useNode()
    const open = ref(false)
    const options = computed(() => props.options)
    const entries = () =>
      options.value
        .filter((option) => !option.disabled)
        .map((option) => ({ key: choiceKey(option.value), label: option.label }))
    const list = useOptionKeys({
      open: () => open.value,
      entries,
      choose(key) {
        const option = options.value.find((item) => choiceKey(item.value) === key)
        if (option) choose(option)
      },
    })
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled) open.value = false
      },
    )
    watch(options, () => list.settle(), { deep: true })
    function show() {
      if (props.disabled || open.value) return
      // The keyboard comes back here when the list closes, however the list was opened.
      host.backend.focus(field.value ?? null)
      list.settle(props.modelValue === null ? undefined : choiceKey(props.modelValue))
      open.value = true
    }
    function choose(option: ChoiceOption) {
      const current = options.value.find((item) => item.value === option.value)
      if (!open.value || props.disabled || !current || current.disabled) return
      if (canChoose(current, props.modelValue)) emit('update:modelValue', current.value)
      open.value = false
    }
    return () => {
      validateChoices(props.options, props.modelValue)
      const target = host.backend.target
      const selected = options.value.find((option) => option.value === props.modelValue)
      const message = props.error || props.helperText
      const { outer, identifier } = rootOf('MSelect', props.accessibilityHidden, attrs, props.id)
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 6,
          width: widthOf(props.width),
          grow: nonNegative(props.grow, 'grow'),
          shrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
          opacity: props.disabled ? 0.45 : 1,
          ...outer,
        },
        [
          fieldLabel(theme.value, target, props.label, Boolean(props.error)),
          trigger(theme.value, target, {
            node: field,
            identifier,
            label: props.label,
            text: selected?.label ?? props.placeholder,
            empty: !selected,
            open: open.value,
            error: Boolean(props.error),
            disabled: props.disabled,
            onPress: show,
          }),
          fieldMessage(theme.value, target, message, Boolean(props.error)),
          h(
            Anchored,
            {
              open: open.value && !props.disabled,
              anchor: () => field.value,
              matchWidth: true,
              identifier: identifier && `${identifier}-list`,
              label: props.label,
              role: 'list',
              initial: () => list.node(list.active.value),
              onDismiss: () => {
                open.value = false
              },
            },
            {
              default: ({ available }: { available: { height: number } }) =>
                listSurface(theme.value, [
                  options.value.length
                    ? h(
                        'scroll',
                        {
                          ref: list.list.scroller,
                          scroll: 'y',
                          direction: 'column',
                          align: 'stretch',
                          gap: 2,
                          height: list.list.limit(listLimit(available, 24)),
                        },
                        options.value.map((option) =>
                          optionRow(theme.value, target, {
                            key: choiceKey(option.value),
                            label: option.label,
                            helperText: option.helperText,
                            selected: option.value === props.modelValue,
                            active: list.active.value === choiceKey(option.value),
                            disabled: Boolean(option.disabled),
                            mark: 'check',
                            role: 'radio',
                            track: list.track,
                            onPress: () => choose(option),
                          }),
                        ),
                      )
                    : h('text', {
                        text: props.emptyText,
                        ...fieldFont(theme.value, target),
                        color: theme.value.colors.muted,
                        paddingX: 10,
                        paddingY: 8,
                      }),
                ]),
            },
          ),
        ],
      )
    }
  },
})

export const MMultiSelect = defineComponent({
  name: 'MMultiSelect',
  inheritAttrs: false,
  props: multiSelectProps,
  emits: { 'update:modelValue': (_values: ChoiceValue[]) => true },
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const host = useDesktopHost()
    const field = useNode()
    const search = ref<{ editor?: NativeNode }>()
    const open = ref(false)
    const query = ref('')
    const visible = computed(() => {
      const filter = query.value.trim().toLocaleLowerCase()
      return props.options.filter((option) => option.label.toLocaleLowerCase().includes(filter))
    })
    const blocked = () => props.disabled || props.readonly
    const unavailable = (option: ChoiceOption) =>
      blocked() ||
      Boolean(option.disabled) ||
      (!props.modelValue.includes(option.value) &&
        props.maxSelected !== undefined &&
        props.modelValue.length >= props.maxSelected)
    const list = useOptionKeys({
      open: () => open.value,
      entries: () =>
        visible.value
          .filter((option) => !unavailable(option))
          .map((option) => ({ key: choiceKey(option.value), label: option.label })),
      choose(key) {
        const option = props.options.find((item) => choiceKey(item.value) === key)
        if (option) toggle(option.value)
      },
    })
    watch(blocked, (value) => {
      if (value) open.value = false
    })
    watch(visible, () => list.settle())
    function toggle(value: ChoiceValue) {
      if (blocked()) return
      const next = toggleMultiSelection(props.options, props.modelValue, value, props.maxSelected)
      if (next) emit('update:modelValue', next)
    }
    function show() {
      if (blocked() || open.value) return
      host.backend.focus(field.value ?? null)
      query.value = ''
      list.settle()
      open.value = true
    }
    return () => {
      validateMultiSelection(props.options, props.modelValue, props.maxSelected)
      if (!props.label.trim()) throw new TypeError('MultiSelect requires a label.')
      const target = host.backend.target
      const selected = props.modelValue.map((value) =>
        props.options.find((option) => option.value === value)!,
      )
      const message = props.error || props.helperText
      const { outer, identifier } = rootOf(
        'MMultiSelect',
        props.accessibilityHidden,
        attrs,
        props.id,
      )
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 6,
          width: widthOf(props.width),
          grow: nonNegative(props.grow, 'grow'),
          shrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
          opacity: blocked() ? 0.45 : 1,
          ...outer,
        },
        [
          fieldLabel(theme.value, target, props.label, Boolean(props.error)),
          trigger(theme.value, target, {
            node: field,
            identifier,
            label: props.label,
            text: selected.length ? `${props.label} · ${selected.length}` : props.placeholder,
            spoken: selected.map((option) => option.label).join(', ') || props.placeholder,
            empty: !selected.length,
            open: open.value,
            error: Boolean(props.error),
            disabled: blocked(),
            onPress: show,
          }),
          selected.length
            ? h(
                'view',
                { direction: 'row', wrap: true, gap: 6, align: 'center' },
                selected.map((option) =>
                  tagChip(theme.value, target, {
                    key: choiceKey(option.value),
                    text: option.label,
                    removeLabel: `${props.removeLabel}: ${option.label}`,
                    disabled: blocked() || Boolean(option.disabled),
                    onRemove: () => {
                      toggle(option.value)
                      host.backend.focus(field.value ?? null)
                    },
                  }),
                ),
              )
            : null,
          fieldMessage(theme.value, target, message, Boolean(props.error)),
          h(
            Anchored,
            {
              open: open.value && !blocked(),
              anchor: () => field.value,
              matchWidth: true,
              identifier: identifier && `${identifier}-list`,
              label: props.label,
              role: 'list',
              initial: () => search.value?.editor,
              onDismiss: () => {
                open.value = false
              },
            },
            {
              default: ({ available }: { available: { height: number } }) =>
                listSurface(theme.value, [
                  h(FieldEditor, {
                    ref: search,
                    label: props.searchLabel,
                    caption: false,
                    icon: 'search',
                    placeholder: props.searchLabel,
                    value: query.value,
                    onInput: (value: string) => {
                      query.value = value
                    },
                    onKey: list.editorKey,
                  }),
                  visible.value.length
                    ? h(
                        'scroll',
                        {
                          ref: list.list.scroller,
                          scroll: 'y',
                          direction: 'column',
                          align: 'stretch',
                          gap: 2,
                          height: list.list.limit(listLimit(available, 140)),
                        },
                        visible.value.map((option) =>
                          optionRow(theme.value, target, {
                            key: choiceKey(option.value),
                            label: option.label,
                            helperText: option.helperText,
                            selected: props.modelValue.includes(option.value),
                            active: list.active.value === choiceKey(option.value),
                            disabled: unavailable(option),
                            mark: 'box',
                            role: 'checkbox',
                            track: list.track,
                            onPress: () => toggle(option.value),
                          }),
                        ),
                      )
                    : h('text', {
                        text: props.emptyLabel,
                        ...fieldFont(theme.value, target),
                        color: theme.value.colors.muted,
                        paddingX: 10,
                        paddingY: 8,
                      }),
                  h('view', { direction: 'row', justify: 'end' }, [
                    h(MButton, {
                      text: props.closeLabel,
                      size: 'sm',
                      onClick: () => {
                        open.value = false
                      },
                    }),
                  ]),
                ]),
            },
          ),
        ],
      )
    }
  },
})

export const MTreeSelect = defineComponent({
  name: 'MTreeSelect',
  inheritAttrs: false,
  props: treeSelectProps,
  emits: {
    'update:modelValue': (_value: string[]) => true,
    'update:expanded': (_value: string[]) => true,
  },
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const field = useNode()
    const search = ref<{ editor?: NativeNode }>()
    const open = ref(false)
    const query = ref('')
    const rows = computed(() => treeSelectRows(props.nodes))
    const visible = computed(() => visibleTreeSelection(rows.value, props.expanded, query.value))
    const choosable = (row: (typeof rows.value)[number]) =>
      !props.disabled && !row.disabled && row.node.selectable !== false
    const list = useOptionKeys({
      open: () => open.value,
      entries: () =>
        visible.value.filter(choosable).map((row) => ({ key: row.node.id, label: row.node.label })),
      choose,
      extra(event, id) {
        const row = visible.value.find((entry) => entry.node.id === id)
        if (!row || query.value) return false
        const parent = !!row.node.children?.length
        const expanded = props.expanded.includes(id)
        if (event.key === 'ArrowRight' && parent && !expanded) {
          expand(id)
          return true
        }
        if (event.key === 'ArrowRight' && parent) {
          const child = visible.value.find((entry) => entry.ancestors.at(-1) === id)
          if (child && list.node(child.node.id)) list.move(child.node.id, true)
          return true
        }
        if (event.key === 'ArrowLeft') {
          if (parent && expanded) expand(id)
          else {
            const above = row.ancestors.at(-1)
            if (above && list.node(above)) list.move(above, true)
          }
          return true
        }
        return event.key === 'ArrowRight'
      },
    })
    useDesktopRemoval(
      () => visible.value.map((row) => row.node.id),
      { kind: 'still', focus: true, enabled: () => props.animated },
      list.list.scroller,
    )
    watch(
      () => props.disabled,
      (value) => {
        if (value) open.value = false
      },
    )
    watch(visible, () => list.settle())
    const mutable = (id: string) =>
      rows.value.some((row) => row.node.id === id && !row.disabled && row.node.selectable !== false)
    function choose(id: string) {
      if (props.disabled) return
      emit(
        'update:modelValue',
        toggleTreeSelection(props.nodes, props.modelValue, id, props.multiple),
      )
      if (!props.multiple) open.value = false
    }
    function expand(id: string) {
      if (props.disabled) return
      emit(
        'update:expanded',
        props.expanded.includes(id)
          ? props.expanded.filter((entry) => entry !== id)
          : [...props.expanded, id],
      )
    }
    function show() {
      if (props.disabled || open.value) return
      host.backend.focus(field.value ?? null)
      query.value = ''
      list.settle(props.modelValue[0])
      open.value = true
    }
    return () => {
      if (!props.multiple && props.modelValue.length > 1)
        throw new RangeError('Single TreeSelect accepts at most one selected ID.')
      const target = host.backend.target
      const { colors } = theme.value
      const selected = props.modelValue.map(
        (id) => rows.value.find((row) => row.node.id === id)?.node.label ?? id,
      )
      const { outer, identifier } = rootOf('MTreeSelect', undefined, attrs, props.id)
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 6,
          opacity: props.disabled ? 0.45 : 1,
          ...outer,
        },
        [
          fieldLabel(theme.value, target, props.label),
          trigger(theme.value, target, {
            node: field,
            identifier,
            label: props.label,
            text: selected.join(', ') || props.placeholder,
            empty: !selected.length,
            open: open.value,
            error: false,
            disabled: props.disabled,
            onPress: show,
          }),
          h(
            Anchored,
            {
              open: open.value && !props.disabled,
              anchor: () => field.value,
              matchWidth: true,
              identifier: identifier && `${identifier}-list`,
              label: props.label,
              role: 'list',
              initial: () => search.value?.editor,
              onDismiss: () => {
                open.value = false
              },
            },
            {
              default: ({ available }: { available: { height: number } }) =>
                listSurface(theme.value, [
                  h(FieldEditor, {
                    ref: search,
                    label: props.searchLabel,
                    caption: false,
                    icon: 'search',
                    placeholder: props.searchLabel,
                    value: query.value,
                    onInput: (value: string) => {
                      query.value = value
                    },
                    onKey: list.editorKey,
                  }),
                  visible.value.length
                    ? h(
                        'scroll',
                        {
                          ref: list.list.scroller,
                          scroll: 'y',
                          direction: 'column',
                          align: 'stretch',
                          gap: 2,
                          height: list.list.limit(listLimit(available, 140)),
                        },
                        visible.value.map((row) => {
                          const id = row.node.id
                          const parent = !!row.node.children?.length
                          const expanded = !!query.value || props.expanded.includes(id)
                          return h(
                            'view',
                            {
                              key: id,
                              direction: 'row',
                              align: 'center',
                              gap: 2,
                              paddingLeft: row.depth * 16,
                            },
                            [
                              parent
                                ? h(
                                    'press',
                                    {
                                      direction: 'row',
                                      justify: 'center',
                                      align: 'center',
                                      width: 24,
                                      height: 24,
                                      radius: 12,
                                      shrink: 0,
                                      disabled: props.disabled || !!query.value || undefined,
                                      focusable: false,
                                      role: 'button',
                                      label: `${expanded ? props.collapseLabel : props.expandLabel}: ${row.node.label}`,
                                      focusColor: colors.primary,
                                      onPress: () => expand(id),
                                    },
                                    [
                                      h(MIcon, {
                                        name: expanded ? 'chevron-down' : 'chevron-right',
                                        size: 16,
                                        tone: 'muted',
                                      }),
                                    ],
                                  )
                                : h('view', { width: 24, height: 24, shrink: 0 }),
                              h(
                                'view',
                                { direction: 'column', align: 'stretch', width: 0, grow: 1 },
                                [
                                  optionRow(theme.value, target, {
                                    key: id,
                                    label: row.node.label,
                                    selected: props.modelValue.includes(id),
                                    active: list.active.value === id,
                                    disabled: !choosable(row),
                                    mark: props.multiple ? 'box' : 'check',
                                    role: props.multiple ? 'checkbox' : 'radio',
                                    track: list.track,
                                    onPress: () => choose(id),
                                  }),
                                ],
                              ),
                            ],
                          )
                        }),
                      )
                    : h('text', {
                        text: props.emptyLabel,
                        ...fieldFont(theme.value, target),
                        color: colors.muted,
                        paddingX: 10,
                        paddingY: 8,
                      }),
                  h('view', { direction: 'row', justify: 'end' }, [
                    h(MButton, {
                      text: props.clearLabel,
                      variant: 'ghost',
                      size: 'sm',
                      disabled: props.disabled || !props.modelValue.some(mutable),
                      onClick: () => {
                        if (props.disabled) return
                        emit(
                          'update:modelValue',
                          props.modelValue.filter((id) => !mutable(id)),
                        )
                        void nextTick(() => list.settle())
                      },
                    }),
                  ]),
                ]),
            },
          ),
        ],
      )
    }
  },
})
