import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import {
  useComponentLayoutWith,
  useComponentMoment,
  useComponentSelection,
} from './component-motion.js'
import { useArrival } from './wayfinding-motion.js'
import { useMavisTheme } from './theme.js'
import type { MotionSurface } from '../experimental.js'
import {
  computed,
  defineComponent,
  h,
  type PropType,
  nextTick,
  onMounted,
  onScopeDispose,
  ref,
  watch,
  type Component,
} from '@vue/runtime-core'
import { filterCommands, type CommandItem } from '../wayfinding.js'
import { choiceKey, type ChoiceValue } from '../choice.js'
import type { InputHandle } from '../input.js'
import { commandPaletteProps } from './wayfinding-props.js'
import { useCachedActivity } from './cached-activity.js'

export interface CommandKeyboard {
  key: string
  isComposing?: boolean
  altKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  preventDefault(): void
}
export function createCommandPalette(
  ui: {
    Sheet: Component
    Input: Component
    Column: Component
    Row: Component
    Text: Component
    Button: Component
    Badge: Component
    Box: Component
    Icon: Component
    reduced: MotionPreference
    focus(component: unknown): void
    shortcut?(callback: () => void, enabled: () => boolean): () => void
  },
  platform: 'web' | 'native',
) {
  const web = platform === 'web'
  const arrival = { arrive: Boolean, index: Number }
  /** One result or heading. It arrives once when it joins the list; focus settles it at once. */
  const Entry = defineComponent({
    name: 'MCommandPaletteEntry',
    props: { ...arrival, lit: Boolean, marker: Object as PropType<MotionSurface> },
    setup(props, { slots }) {
      const reduced = useReducedMotion(ui.reduced)
      const { theme } = useMavisTheme()
      const motion = useArrival({ animated: props.arrive, index: props.index, reduced })
      return () =>
        h(
          ui.Box,
          {
            motionSurface: motion.surface,
            ...(web ? { onFocusin: motion.settle } : {}),
          },
          () => [
            props.lit && props.marker
              ? h(ui.Box, {
                  radius: 'md',
                  backgroundColor: theme.value.colors.elevated,
                  motionSurface: props.marker,
                  accessibilityHidden: true,
                  ...(web ? { class: 'm-command-marker' } : { isUserInteractionEnabled: false }),
                })
              : null,
            slots.default?.(),
          ],
        )
    },
  })
  /** Loading or no results. An empty list answers each further search with a small shake. */
  const Status = defineComponent({
    name: 'MCommandPaletteStatus',
    props: {
      ...arrival,
      text: { type: String, required: true as const },
      empty: Boolean,
      query: String,
    },
    setup(props) {
      const reduced = useReducedMotion(ui.reduced)
      const motion = useArrival({ animated: props.arrive, index: props.index, reduced })
      const mark = useComponentMoment(
        () => props.query,
        (query, previous) =>
          props.empty && previous !== undefined && query !== previous ? 'shake' : false,
        { appear: props.arrive && props.empty && !reduced() ? 'pop' : false },
      )
      return () =>
        h(ui.Box, { motionSurface: motion.surface }, () =>
          h(ui.Column, { gap: 'sm', align: 'center', paddingY: 'md' }, () => [
            props.empty
              ? h(ui.Icon, {
                  name: 'search-x',
                  size: 28,
                  tone: 'muted',
                  motionSurface: mark.surface,
                  accessibilityHidden: true,
                })
              : null,
            h(ui.Text, {
              text: props.text,
              tone: 'muted',
              align: 'center',
              ...(web ? { role: 'status' } : { accessibilityLiveRegion: 'polite' }),
            }),
          ]),
        )
    },
  })
  return defineComponent({
    name: 'MCommandPalette',
    inheritAttrs: false,
    props: commandPaletteProps,
    emits: {
      'update:open': (_value: boolean) => true,
      'update:query': (_value: string) => true,
      select: (_key: ChoiceValue, _item: CommandItem) => true,
    },
    setup(props, { attrs, emit }) {
      const active = useCachedActivity()
      const local = ref('')
      const input = ref<InputHandle>()
      const buttons = new Map<string, unknown>()
      const query = computed(() => props.query ?? local.value)
      const matches = computed(() => filterCommands(props.items, query.value))
      const resultsMotion = useComponentLayoutWith(
        () => [props.loading, matches.value.map((item) => item.value)],
        { exit: { opacity: 0, scale: 0.97 } },
      )
      const focusedRow = ref<string>()
      // Keyboard focus wins; otherwise a typed query marks the result that Enter would run.
      const highlighted = computed(() => {
        if (focusedRow.value !== undefined) return focusedRow.value
        if (!query.value.trim() || props.loading) return undefined
        const first = matches.value.find((item) => !item.disabled)
        return first ? choiceKey(first.value) : undefined
      })
      const selection = useComponentSelection(() => highlighted.value)
      const heading = (index: number) => {
        const item = matches.value[index]!
        return Boolean(item.group && item.group !== matches.value[index - 1]?.group)
      }
      let shown: Set<string> | undefined
      let ready = false
      onMounted(() => {
        ready = true
      })
      function update(value: string) {
        local.value = value
        emit('update:query', value)
      }
      function select(item: CommandItem) {
        if (!props.open || props.disabled || props.loading || item.disabled) return
        emit('select', item.value, item)
        emit('update:open', false)
      }
      let release = () => {}
      onMounted(() => {
        release =
          ui.shortcut?.(
            () => emit('update:open', !props.open),
            () => active.value && props.shortcut && !props.disabled,
          ) ?? release
      })
      onScopeDispose(() => release())
      watch(
        () => props.open,
        (open) => {
          if (open) return
          shown = undefined
          focusedRow.value = undefined
          if (props.query === undefined) local.value = ''
        },
      )
      watch(
        () => props.disabled,
        (disabled) => {
          if (disabled && props.open) emit('update:open', false)
        },
      )
      function keys(event: CommandKeyboard, item?: CommandItem) {
        if (
          event.isComposing ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          props.loading ||
          props.disabled
        )
          return
        const available = matches.value.filter((entry) => !entry.disabled)
        if (!available.length) return
        const current = item ? available.findIndex((entry) => entry.value === item.value) : -1
        let next: number
        if (event.key === 'ArrowDown') next = Math.min(current + 1, available.length - 1)
        else if (event.key === 'ArrowUp') next = current < 0 ? available.length - 1 : current - 1
        else if (item && event.key === 'Home') next = 0
        else if (item && event.key === 'End') next = available.length - 1
        else if (!item && event.key === 'Enter') {
          event.preventDefault()
          select(available[0]!)
          return
        } else return
        event.preventDefault()
        if (next < 0) input.value?.focus()
        else ui.focus(buttons.get(choiceKey(available[next]!.value)))
      }
      return () => {
        if (!props.label.trim() || !props.searchLabel.trim())
          throw new TypeError('Command palette requires a title and search label.')
        return h(
          ui.Sheet,
          {
            ...attrs,
            id: props.id,
            open: props.open && !props.disabled,
            title: props.label,
            closeLabel: props.closeLabel,
            returnFocus: props.returnFocus,
            gap: 'md',
            'onUpdate:open': (open: boolean) => emit('update:open', open),
          },
          () => [
            h(ui.Input, {
              ref: input,
              label: props.searchLabel,
              placeholder: props.placeholder,
              modelValue: query.value,
              disabled: props.disabled,
              'onUpdate:modelValue': update,
              onSubmit: web
                ? undefined
                : () => {
                    const first = matches.value.find((item) => !item.disabled)
                    if (first) select(first)
                  },
              ...(web
                ? {
                    onKeydown: (event: CommandKeyboard) => keys(event),
                    onVnodeMounted: () =>
                      void nextTick(() => {
                        if (props.open) input.value?.focus()
                      }),
                  }
                : {}),
            }),
            h(ui.Column, { motionRegion: selection.region }, () =>
              h(
                ui.Column,
                {
                  gap: 'xs',
                  motionRegion: resultsMotion,
                  ...(web
                    ? {
                        class: 'm-command-results',
                        role: 'group',
                        'aria-label': props.label,
                        'aria-busy': props.loading,
                      }
                    : {}),
                },
                () => {
                  const ids = props.loading
                    ? ['status:loading']
                    : matches.value.length
                      ? matches.value.flatMap((item, index) => [
                          ...(heading(index) ? [`group:${choiceKey(item.value)}`] : []),
                          choiceKey(item.value),
                        ])
                      : ['status:empty']
                  const previous = shown
                  shown = new Set(ids)
                  let arriving = 0
                  const order = new Map<string, number>()
                  for (const key of ids) if (!previous?.has(key)) order.set(key, arriving++)
                  const arrive = (key: string) => ({
                    key,
                    arrive: ready && order.has(key),
                    index: order.get(key),
                  })
                  if (props.loading || !matches.value.length)
                    return h(Status, {
                      ...arrive(ids[0]!),
                      text: props.loading ? props.loadingLabel : props.emptyLabel,
                      empty: !props.loading,
                      query: query.value,
                    })
                  const lit = highlighted.value
                  return matches.value.flatMap((item, index) => [
                    heading(index)
                      ? h(Entry, arrive(`group:${choiceKey(item.value)}`), () =>
                          h(ui.Text, {
                            text: item.group,
                            variant: 'overline',
                            tone: 'muted',
                          }),
                        )
                      : null,
                    h(
                      Entry,
                      {
                        ...arrive(choiceKey(item.value)),
                        lit: lit === choiceKey(item.value),
                        marker: selection.marker,
                        ...(web
                          ? {
                              onFocusin: () => {
                                focusedRow.value = choiceKey(item.value)
                              },
                              onFocusout: () => {
                                if (focusedRow.value === choiceKey(item.value))
                                  focusedRow.value = undefined
                              },
                            }
                          : {}),
                      },
                      () =>
                        h(
                          ui.Column,
                          { gap: 'xs', paddingY: 'xs', ...(web ? { class: 'm-command-row' } : {}) },
                          () => [
                            h(
                              ui.Button,
                              {
                                ref: (value: unknown) => {
                                  if (value) buttons.set(choiceKey(item.value), value)
                                  else buttons.delete(choiceKey(item.value))
                                },
                                text: item.label,
                                icon: item.icon,
                                variant: 'ghost',
                                disabled: item.disabled,
                                accessibilityLabel: `${item.label}${item.shortcut ? ` ${item.shortcut}` : ''}`,
                                ...(web
                                  ? {
                                      style: { justifyContent: 'flex-start' },
                                      onKeydown: (event: CommandKeyboard) => keys(event, item),
                                    }
                                  : {}),
                                onClick: () => select(item),
                              },
                              item.shortcut
                                ? {
                                    trailing: () => [
                                      web ? ' ' : null,
                                      h(ui.Badge, {
                                        text: item.shortcut,
                                        accessibilityHidden: true,
                                      }),
                                    ],
                                  }
                                : undefined,
                            ),
                            item.description
                              ? h(ui.Text, {
                                  text: item.description,
                                  variant: 'caption',
                                  tone: 'muted',
                                  paddingX: 'sm',
                                })
                              : null,
                          ],
                        ),
                    ),
                  ])
                },
              ),
            ),
          ],
        )
      }
    },
  })
}
