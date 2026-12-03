import { computed, defineComponent, h, shallowRef } from 'vue'
import {
  uniqueAdvanced,
  updateNotifications,
  type MavisNotification,
} from '@getcortexlabs/mavis-core'
import { notificationCenterProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton, MCard } from './actions.js'
import { MColumn, MRow } from './layout.js'
import { MIcon, MText } from './text.js'
import { MBadge } from './status.js'

/**
 * The notifications of the application, grouped, in the window. The model belongs to the
 * application; posting to the notification centre of the system is not this component's job.
 */
export const MNotificationCenter = defineComponent({
  name: 'MNotificationCenter',
  inheritAttrs: false,
  props: notificationCenterProps,
  emits: {
    'update:modelValue': (_value: MavisNotification[]) => true,
    'update:filter': (_value: 'all' | 'unread') => true,
    action: (_id: string) => true,
  },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const unreadFilter = shallowRef<{ $el?: NativeNode }>()
    const visible = computed(() =>
      props.modelValue.filter((item) => props.filter === 'all' || !item.read),
    )
    const unread = computed(() => props.modelValue.filter((item) => !item.read).length)
    function change(ids: string[], action: 'read' | 'unread' | 'dismiss') {
      if (props.disabled) return
      emit('update:modelValue', updateNotifications(props.modelValue, ids, action))
      // The control that was pressed may be gone: the keyboard goes to the filter, as elsewhere.
      if (action === 'dismiss' || (action === 'read' && props.filter === 'unread'))
        host.afterLayout(() => {
          const node = unreadFilter.value?.$el
          if (node && !host.closed) host.backend.focus(node)
        })
    }
    const filter = (value: 'all' | 'unread', text: string) =>
      h(MButton, {
        ref: value === 'unread' ? unreadFilter : undefined,
        text,
        size: 'sm',
        variant: props.filter === value ? 'secondary' : 'ghost',
        disabled: props.disabled,
        native: { state: props.filter === value ? 'checked' : 'unchecked' },
        onClick: () => {
          if (!props.disabled) emit('update:filter', value)
        },
      })
    const card = (item: MavisNotification) => {
      const { colors } = theme.value
      const locked = props.disabled || item.disabled
      return h(
        MCard,
        {
          key: item.id,
          padding: 'md',
          gap: 'sm',
          native: { borderColor: item.read ? colors.border : colors.primary },
        },
        () => [
          h(MRow, { gap: 'sm', align: 'center' }, () => [
            h(MText, { text: item.title, variant: 'heading', grow: 1 }),
            item.read
              ? null
              : h(MColumn, {
                  width: 8,
                  height: 8,
                  radius: 'full',
                  backgroundColor: colors.primary,
                  accessibilityHidden: true,
                }),
          ]),
          item.description ? h(MText, { text: item.description, tone: 'muted' }) : null,
          item.time ? h(MText, { text: item.time, variant: 'caption', tone: 'muted' }) : null,
          h(MRow, { gap: 'xs', wrap: true, align: 'center' }, () => [
            item.actionLabel
              ? h(MButton, {
                  text: item.actionLabel,
                  size: 'sm',
                  disabled: locked,
                  onClick: () => {
                    if (!locked) emit('action', item.id)
                  },
                })
              : null,
            h(MButton, {
              text: item.read ? props.unreadActionLabel : props.readLabel,
              size: 'sm',
              variant: 'ghost',
              disabled: locked,
              accessibilityLabel: `${item.read ? props.unreadActionLabel : props.readLabel}: ${item.title}`,
              onClick: () => change([item.id], item.read ? 'unread' : 'read'),
            }),
            item.dismissible !== false
              ? h(MButton, {
                  text: props.dismissLabel,
                  size: 'sm',
                  variant: 'ghost',
                  disabled: locked,
                  accessibilityLabel: `${props.dismissLabel}: ${item.title}`,
                  onClick: () => change([item.id], 'dismiss'),
                })
              : null,
          ]),
        ],
      )
    }
    return () => {
      uniqueAdvanced(props.modelValue, 'NotificationCenter', 1000)
      if (props.modelValue.some((item) => !item.title.trim()))
        throw new TypeError('Notifications require a title.')
      const groups = [...new Set(visible.value.map((item) => item.group ?? props.ungroupedLabel))]
      return h(
        'view',
        {
          direction: 'column',
          gap: theme.value.space.md,
          ...hostAttrs('MNotificationCenter', { id: props.id }, attrs),
          role: 'group',
          label: props.label,
        },
        [
          h(MRow, { gap: 'sm', align: 'center' }, () => [
            h(MIcon, { name: 'bell', tone: 'primary' }),
            h(MText, { text: props.label, variant: 'heading', grow: 1 }),
            h(MBadge, {
              text: unread.value,
              tone: 'primary',
              accessibilityLabel: `${props.unreadLabel}: ${unread.value}`,
            }),
          ]),
          h(MRow, { gap: 'sm', wrap: true, align: 'center' }, () => [
            filter('all', props.allLabel),
            filter('unread', props.unreadLabel),
            h(MButton, {
              text: props.readAllLabel,
              size: 'sm',
              variant: 'ghost',
              disabled:
                props.disabled || !props.modelValue.some((item) => !item.read && !item.disabled),
              onClick: () =>
                change(
                  props.modelValue.map((item) => item.id),
                  'read',
                ),
            }),
          ]),
          h(MColumn, { gap: 'sm' }, () =>
            visible.value.length
              ? groups.flatMap((group, index) => [
                  h(
                    MColumn,
                    {
                      key: `group:${group}`,
                      native: index ? { paddingTop: theme.value.space.sm } : undefined,
                    },
                    () => h(MText, { text: group, weight: '600', tone: 'muted', as: 'h3' }),
                  ),
                  ...visible.value
                    .filter((item) => (item.group ?? props.ungroupedLabel) === group)
                    .map(card),
                ])
              : [
                  h(MCard, { key: 'empty', padding: 'lg' }, () =>
                    h(MText, { text: props.emptyLabel, tone: 'muted' }),
                  ),
                ],
          ),
        ],
      )
    }
  },
})
