import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import { defineComponent, h, onBeforeUnmount, ref, watch, type Component } from '@vue/runtime-core'
import { choiceKey, type ChoiceValue } from '../choice.js'
import { validateMenu, type MenuAction } from '../collections.js'
import type { PopoverCloseReason } from '../popover.js'
import { menuChoiceHold } from '../overlay-motion.js'
import { menuProps } from './navigation-props.js'
import { MThemeProvider } from './theme-provider.js'
import { useMavisTheme } from './theme.js'

export function createMenu(
  ui: {
    Popover: Component
    Column: Component
    Text: Component
    Button: Component
    Separator: Component
    /** Optional private wrapper that plays an action's arrival and its chosen moment. */
    Item?: Component
    /** The renderer's reduced-motion preference; without it a choice closes at once. */
    reduced?: MotionPreference
  },
  keyboard?: (event: unknown) => void,
) {
  return defineComponent({
    name: 'MMenu',
    inheritAttrs: false,
    props: menuProps,
    emits: {
      'update:open': (_open: boolean) => true,
      select: (_value: ChoiceValue, _item: MenuAction) => true,
      close: (_reason: PopoverCloseReason) => true,
    },
    setup(props, { attrs, emit }) {
      const reduced = useReducedMotion(ui.reduced, completeChoice)
      const { theme } = useMavisTheme()
      const chosen = ref<string>()
      let timer: ReturnType<typeof setTimeout> | undefined
      function settle() {
        if (timer) clearTimeout(timer)
        timer = undefined
        chosen.value = undefined
      }
      function completeChoice() {
        if (!timer) return
        settle()
        if (props.open && !props.disabled) finish()
      }
      function finish() {
        emit('update:open', false)
        emit('close', 'select')
      }
      watch(
        () => props.open,
        (open) => {
          if (!open) settle()
        },
      )
      onBeforeUnmount(settle)
      return () => {
        validateMenu(props.items)
        const { items: _items, ...presentation } = props
        return h(
          ui.Popover,
          {
            ...attrs,
            ...presentation,
            role: 'menu',
            padding: 'xs',
            'onUpdate:open': (open: boolean) => emit('update:open', open),
            onClose: (reason: PopoverCloseReason) => emit('close', reason),
          },
          () =>
            h(ui.Column, { gap: 'xs', ...(keyboard ? { onKeydown: keyboard } : {}) }, () => {
              let order = 0
              const above = props.placement.startsWith('top')
              return props.items.map((item) => {
                if ('type' in item)
                  return item.type === 'separator'
                    ? h(ui.Separator, { key: `decoration:${item.key}` })
                    : h(ui.Text, {
                        key: `decoration:${item.key}`,
                        text: item.label,
                        accessibilityLabel: item.label,
                        variant: 'overline',
                        tone: 'muted',
                      })
                const action = () =>
                  h(ui.Button, {
                    key: choiceKey(item.value),
                    text: item.label,
                    accessibilityLabel: item.label,
                    icon: item.icon,
                    variant: 'ghost',
                    disabled: item.disabled,
                    ...(keyboard
                      ? {
                          role: 'menuitem',
                          tabindex: -1,
                          style: {
                            justifyContent: 'flex-start',
                            color: item.destructive ? theme.value.colors.danger : undefined,
                          },
                        }
                      : {}),
                    onClick: () => {
                      if (!props.open || props.disabled || item.disabled || chosen.value) return
                      emit('select', item.value, item)
                      const hold = ui.Item
                        ? menuChoiceHold(theme.value, !ui.reduced || reduced())
                        : 0
                      if (!hold) return finish()
                      chosen.value = choiceKey(item.value)
                      timer = setTimeout(completeChoice, hold)
                    },
                  })
                const index = order++
                const content = ui.Item
                  ? () =>
                      h(
                        ui.Item!,
                        { index, above, chosen: chosen.value === choiceKey(item.value) },
                        action,
                      )
                  : action
                return h(
                  MThemeProvider,
                  {
                    key: choiceKey(item.value),
                    theme: item.destructive
                      ? {
                          ...theme.value,
                          colors: { ...theme.value.colors, text: theme.value.colors.danger },
                        }
                      : theme.value,
                  },
                  content,
                )
              })
            }),
        )
      }
    },
  })
}
