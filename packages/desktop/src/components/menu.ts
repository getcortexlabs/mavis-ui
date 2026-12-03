import { defineComponent, h, provide, ref, type PropType } from 'vue'
import {
  choiceKey,
  uniqueActions,
  validateMenu,
  type ChoiceValue,
  type IconName,
  type MenuAction,
  type MenuItem,
  type PopoverCloseReason,
  type SpeedDialAction,
} from '@getcortexlabs/mavis-core'
import {
  createTurn,
  menuProps,
  popoverTriggerGlyph,
  speedDialProps,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import { typography } from '../style.js'
import { MIcon } from './text.js'
import { MPopover } from './MPopover.js'
import { MBox } from './layout.js'

/** One action of a menu: a row that lights up under the pointer and takes the keyboard. */
const MenuRow = defineComponent({
  name: 'MavisMenuRow',
  props: {
    label: { type: String, required: true },
    icon: String as PropType<IconName>,
    destructive: Boolean,
    disabled: Boolean,
  },
  emits: { choose: () => true },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const { target } = useDesktopHost().backend
    const hovered = ref(false)
    return () => {
      const { colors, space, radius } = theme.value
      const tone = props.destructive ? 'danger' : 'text'
      return h(
        'press',
        {
          direction: 'row',
          align: 'center',
          gap: space.sm,
          minHeight: 32,
          paddingX: space.sm,
          paddingY: space.xs,
          radius: radius.sm,
          backgroundColor: hovered.value && !props.disabled ? colors.elevated : undefined,
          opacity: props.disabled ? 0.45 : 1,
          disabled: props.disabled || undefined,
          focusColor: colors.primary,
          role: 'button',
          label: props.label,
          onPress: () => emit('choose'),
          onHover: (inside: boolean) => {
            hovered.value = inside
          },
        },
        [
          props.icon
            ? h(MIcon, { name: props.icon, size: 16, tone: props.destructive ? 'danger' : 'muted' })
            : null,
          h('text', {
            text: props.label,
            ...typography(theme.value, target, 'body'),
            color: colors[tone],
            maxLines: 1,
            width: 0,
            grow: 1,
            accessibilityHidden: true,
          }),
        ],
      )
    }
  },
})

const MenuSeparator = defineComponent({
  name: 'MavisMenuSeparator',
  setup() {
    const { theme } = useMavisTheme()
    return () =>
      h('view', { paddingY: theme.value.space.xs, accessibilityHidden: true }, [
        h('view', { height: 1, backgroundColor: theme.value.colors.border }),
      ])
  },
})

const MenuGroup = defineComponent({
  name: 'MavisMenuGroup',
  props: { label: { type: String, required: true } },
  setup(props) {
    const { theme } = useMavisTheme()
    const { target } = useDesktopHost().backend
    return () =>
      h('view', { paddingX: theme.value.space.sm, paddingTop: theme.value.space.xs }, [
        h('text', {
          text: props.label,
          ...typography(theme.value, target, 'overline'),
          color: theme.value.colors.muted,
          heading: 3,
        }),
      ])
  },
})

export const MMenu = defineComponent({
  name: 'MMenu',
  inheritAttrs: false,
  props: menuProps,
  emits: {
    'update:open': (_open: boolean) => true,
    select: (_value: ChoiceValue, _item: MenuAction) => true,
    close: (_reason: PopoverCloseReason) => true,
  },
  setup(props, { attrs, emit }) {
    function choose(item: MenuAction) {
      if (!props.open || props.disabled || item.disabled) return
      emit('select', item.value, item)
      emit('update:open', false)
      emit('close', 'select')
    }
    const entry = (item: MenuItem) =>
      'type' in item
        ? item.type === 'separator'
          ? h(MenuSeparator, { key: `decoration:${item.key}` })
          : h(MenuGroup, { key: `decoration:${item.key}`, label: item.label })
        : h(MenuRow, {
            key: choiceKey(item.value),
            label: item.label,
            icon: item.icon,
            destructive: item.destructive,
            disabled: props.disabled || item.disabled,
            onChoose: () => choose(item),
          })
    return () => {
      validateMenu(props.items)
      const { items: _items, ...presentation } = props
      return h(
        MPopover,
        {
          ...attrs,
          ...presentation,
          role: 'menu',
          padding: 'xs',
          'onUpdate:open': (open: boolean) => emit('update:open', open),
          onClose: (reason: PopoverCloseReason) => emit('close', reason),
        },
        { default: () => props.items.map(entry) },
      )
    }
  },
})

const Turn = createTurn({ Box: MBox })

/** On the desktop a speed dial is a button that opens a menu of its actions. */
export const MSpeedDial = defineComponent({
  name: 'MSpeedDial',
  inheritAttrs: false,
  props: speedDialProps,
  emits: {
    'update:open': (_open: boolean) => true,
    select: (_value: ChoiceValue, _action: SpeedDialAction) => true,
    close: (_reason: string) => true,
  },
  setup(props, { attrs, emit }) {
    // The trigger's plus turns into the close mark and back.
    provide(popoverTriggerGlyph, () =>
      h(
        Turn,
        { value: props.open ? 'x' : props.icon },
        {
          default: ({ value }: { value: IconName }) =>
            h(MIcon, { name: value, size: 'md', tone: 'onPrimary' }),
        },
      ),
    )
    return () =>
      h(
        MPopover,
        {
          ...attrs,
          id: props.id,
          label: props.label,
          triggerLabel: props.label,
          icon: props.open ? 'x' : props.icon,
          variant: 'primary',
          open: props.open,
          disabled: props.disabled,
          placement: props.direction === 'up' ? 'top-end' : 'bottom-end',
          width: 260,
          padding: 'xs',
          role: 'menu',
          'onUpdate:open': (open: boolean) => emit('update:open', open),
          onClose: (reason: string) => emit('close', reason),
        },
        {
          default: () => [
            ...uniqueActions(props.actions).map((action) =>
              h(MenuRow, {
                key: `${typeof action.value}:${action.value}`,
                label: action.label,
                icon: action.icon,
                disabled: props.disabled || action.disabled,
                onChoose: () => {
                  if (props.disabled || action.disabled) return
                  emit('select', action.value, action)
                  emit('update:open', false)
                },
              }),
            ),
            h(MenuSeparator, { key: 'separator' }),
            h(MenuRow, {
              key: 'close',
              label: props.closeLabel,
              onChoose: () => {
                emit('update:open', false)
                emit('close', 'action')
              },
            }),
          ],
        },
      )
  },
})
