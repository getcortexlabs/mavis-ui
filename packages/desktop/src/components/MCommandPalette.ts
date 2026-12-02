import { computed, defineComponent, h, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  choiceKey,
  filterCommands,
  type ChoiceValue,
  type CommandItem,
} from '@getcortexlabs/mavis-core'
import { commandPaletteProps, useButtonAction, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { checkRefused } from '../contract.js'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs, typography } from '../style.js'
import { MInput } from './MInput.js'
import { Anchored } from './anchored.js'
import { MIcon } from './text.js'
import {
  PanelHeader,
  findKind,
  nodeOf,
  reveal,
  scrimColor,
  surface,
  useEntrance,
  within,
} from './overlay.js'

const paletteWidth = 560

/**
 * Commands filtered as they are typed. The field keeps the keyboard: the arrow keys move the
 * highlighted command and Enter runs it. With `shortcut`, Command-K on the Mac and Control-K on
 * Windows opens and closes it.
 */
export const MCommandPalette = defineComponent({
  name: 'MCommandPalette',
  inheritAttrs: false,
  props: commandPaletteProps,
  emits: {
    'update:open': (_value: boolean) => true,
    'update:query': (_value: string) => true,
    select: (_key: ChoiceValue, _item: CommandItem) => true,
  },
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const panel = useNode()
    const layer = shallowRef<{ node?: NativeNode }>()
    const field = shallowRef()
    const rows = new Map<string, NativeNode>()
    useEntrance(panel)
    const local = ref('')
    const chosen = ref<string>()
    const query = computed(() => props.query ?? local.value)
    const matches = computed(() => filterCommands(props.items, query.value))
    const enabled = computed(() => matches.value.filter((item) => !item.disabled))
    const highlighted = computed(() => {
      if (props.loading) return undefined
      if (chosen.value && enabled.value.some((item) => choiceKey(item.value) === chosen.value))
        return chosen.value
      if (!query.value.trim()) return undefined
      const first = enabled.value[0]
      return first ? choiceKey(first.value) : undefined
    })
    const shown = () => props.open && !props.disabled
    const editor = () => findKind(nodeOf(field.value), 'input')

    function update(value: string) {
      local.value = value
      chosen.value = undefined
      emit('update:query', value)
    }
    function select(item: CommandItem) {
      if (!shown() || props.loading || item.disabled) return
      emit('select', item.value, item)
      emit('update:open', false)
    }
    function move(index: number) {
      const item = enabled.value[index]
      if (!item) return
      const key = choiceKey(item.value)
      chosen.value = key
      host.afterLayout(() => {
        if (reveal(host, rows.get(key))) host.layout()
      })
    }
    function keys(event: KeyEvent) {
      if (event.mod || event.alt || props.loading) return false
      const input = editor()
      if (!input || host.backend.focused() !== input) return false
      const items = enabled.value
      const index = items.findIndex((item) => choiceKey(item.value) === highlighted.value)
      if (event.key === 'ArrowDown') move(index < 0 ? 0 : Math.min(index + 1, items.length - 1))
      else if (event.key === 'ArrowUp') move(index < 0 ? items.length - 1 : Math.max(index - 1, 0))
      else if (event.key === 'PageDown') move(items.length - 1)
      else if (event.key === 'PageUp') move(0)
      else if (event.key === 'Enter') {
        const item = items[index] ?? items[0]
        if (item) select(item)
      } else return false
      return true
    }
    function toggle(event: KeyEvent) {
      if (!event.mod || event.alt || event.shift || event.key.toLowerCase() !== 'k') return false
      // A field of the screen keeps its own Command-K, as an editable element does on the Web.
      const focused = host.backend.focused()
      if (focused?.kind === 'input' && !within(focused, layer.value?.node)) return false
      emit('update:open', !props.open)
      return true
    }

    let releaseKeys: (() => void) | undefined
    let releaseShortcut: (() => void) | undefined
    watch(
      shown,
      (open) => {
        releaseKeys?.()
        releaseKeys = open ? host.onKey(keys) : undefined
      },
      { immediate: true },
    )
    watch(
      () => props.shortcut && !props.disabled,
      (active) => {
        releaseShortcut?.()
        releaseShortcut = active ? host.onKey(toggle) : undefined
      },
      { immediate: true },
    )
    watch(
      () => props.open,
      (open) => {
        if (open) return
        chosen.value = undefined
        if (props.query === undefined) local.value = ''
      },
    )
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled && props.open) emit('update:open', false)
      },
    )
    onBeforeUnmount(() => {
      releaseKeys?.()
      releaseShortcut?.()
      releaseKeys = releaseShortcut = undefined
    })

    function results() {
      const { colors, space, radius } = theme.value
      const { target } = host.backend
      const muted = (text: string) =>
        h('text', {
          text,
          ...typography(theme.value, target, 'body'),
          color: colors.muted,
          textAlign: 'center',
        })
      if (props.loading)
        return [
          h(
            'view',
            {
              key: 'status:loading',
              direction: 'row',
              justify: 'center',
              align: 'center',
              gap: space.sm,
              paddingY: space.md,
              role: 'status',
              label: props.loadingLabel,
            },
            [h('spinner', { size: 16, color: colors.muted }), muted(props.loadingLabel)],
          ),
        ]
      if (!matches.value.length)
        return [
          h(
            'view',
            {
              key: 'status:empty',
              direction: 'column',
              align: 'center',
              gap: space.sm,
              paddingY: space.md,
              role: 'status',
              label: props.emptyLabel,
            },
            [h(MIcon, { name: 'search-x', size: 28, tone: 'muted' }), muted(props.emptyLabel)],
          ),
        ]
      const lit = highlighted.value
      return matches.value.flatMap((item, index) => {
        const key = choiceKey(item.value)
        const heading = Boolean(item.group && item.group !== matches.value[index - 1]?.group)
        return [
          heading
            ? h('view', { key: `group:${key}`, paddingX: space.sm, paddingTop: space.sm }, [
                h('text', {
                  text: item.group,
                  ...typography(theme.value, target, 'overline'),
                  color: colors.muted,
                  heading: 3,
                }),
              ])
            : null,
          h(
            'press',
            {
              key,
              ref: (node: unknown) => {
                if (node) rows.set(key, node as NativeNode)
                else rows.delete(key)
              },
              direction: 'row',
              align: 'center',
              gap: space.sm,
              minHeight: 36,
              paddingX: space.sm,
              paddingY: space.xs,
              radius: radius.md,
              backgroundColor: lit === key ? colors.elevated : undefined,
              opacity: item.disabled ? 0.45 : 1,
              disabled: item.disabled || undefined,
              // The field keeps the keyboard; the arrow keys reach every command from it.
              focusable: false,
              role: 'button',
              label: `${item.label}${item.shortcut ? ` ${item.shortcut}` : ''}`,
              state: lit === key ? 'highlighted' : undefined,
              onPress: () => select(item),
              onHover: (inside: boolean) => {
                if (inside && !item.disabled) chosen.value = key
              },
            },
            [
              item.icon ? h(MIcon, { name: item.icon, tone: 'muted', size: 18 }) : null,
              h('view', { direction: 'column', gap: 2, width: 0, grow: 1 }, [
                h('text', {
                  text: item.label,
                  ...typography(theme.value, target, 'body'),
                  color: colors.text,
                  maxLines: 1,
                  accessibilityHidden: true,
                }),
                item.description
                  ? h('text', {
                      text: item.description,
                      ...typography(theme.value, target, 'caption'),
                      color: colors.muted,
                      accessibilityHidden: true,
                    })
                  : null,
              ]),
              item.shortcut
                ? h(
                    'view',
                    {
                      paddingX: space.xs,
                      paddingY: 2,
                      radius: radius.sm,
                      borderWidth: 1,
                      borderColor: colors.border,
                      shrink: 0,
                      accessibilityHidden: true,
                    },
                    [
                      h('text', {
                        text: item.shortcut,
                        ...typography(theme.value, target, 'caption'),
                        color: colors.muted,
                        maxLines: 1,
                      }),
                    ],
                  )
                : null,
            ],
          ),
        ]
      })
    }

    return () => {
      checkRefused('MCommandPalette', props)
      if (!props.label.trim() || !props.searchLabel.trim())
        throw new TypeError('Command palette requires a title and search label.')
      const own = hostAttrs('MCommandPalette', { id: props.id }, attrs)
      const { space } = theme.value
      return h(
        Anchored,
        {
          ref: layer,
          open: shown(),
          identifier: own.identifier as string | undefined,
          label: props.label,
          role: 'dialog',
          scrim: scrimColor,
          initial: editor,
          onDismiss: () => emit('update:open', false),
        },
        {
          default: ({ available }: { available: { width: number; height: number } }) =>
            h(
              'view',
              {
                ref: panel,
                direction: 'column',
                align: 'stretch',
                gap: space.md,
                width: Math.min(paletteWidth, available.width),
                paddingY: space.md,
                shrink: 1,
                ...surface(theme.value),
              },
              [
                h(PanelHeader, {
                  title: props.label,
                  closeLabel: props.closeLabel,
                  paddingX: space.lg,
                  onClose: () => emit('update:open', false),
                }),
                h('view', { direction: 'column', align: 'stretch', paddingX: space.lg }, [
                  h(MInput, {
                    ref: field,
                    label: props.searchLabel,
                    placeholder: props.placeholder,
                    modelValue: query.value,
                    disabled: props.disabled,
                    icon: 'search',
                    'onUpdate:modelValue': update,
                  }),
                ]),
                h(
                  'scroll',
                  {
                    scroll: 'y',
                    direction: 'column',
                    align: 'stretch',
                    gap: 2,
                    paddingX: space.sm,
                    shrink: 1,
                    label: props.label,
                    role: 'list',
                  },
                  results(),
                ),
              ],
            ),
        },
      )
    }
  },
})
