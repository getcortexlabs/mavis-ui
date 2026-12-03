import { useDesktopRemoval } from './collection-motion.js'
import { defineComponent, h, ref, type SlotsType, type VNode } from 'vue'
import {
  accordionFocusTarget,
  choiceKey,
  listItemLabel,
  resolveRadius,
  resolveSpace,
  toggleAccordion,
  validateAccordion,
  validateTimeline,
  type AccordionPanelProps,
  type TimelineItem,
} from '@getcortexlabs/mavis-core'
import {
  accordionEmits,
  accordionProps,
  actionEmits,
  listItemProps,
  timelineProps,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { boxProps, hostAttrs } from '../style.js'
import { MReveal } from './MReveal.js'
import { MIcon, MText } from './text.js'

export const MListItem = defineComponent({
  name: 'MListItem',
  inheritAttrs: false,
  props: listItemProps,
  emits: actionEmits,
  slots: Object as SlotsType<{ leading?: () => VNode[]; trailing?: () => VNode[] }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const pressed = ref(false)
    return () => {
      const { colors } = theme.value
      const space = resolveSpace(theme.value, 'md')
      const { width, grow, shrink: shrinks } = boxProps(theme.value, props, shrink.value)
      const interactive = props.interactive
      return h(
        interactive ? 'press' : 'view',
        {
          direction: 'row',
          align: 'center',
          gap: space,
          paddingX: space,
          paddingY: space,
          radius: resolveRadius(theme.value, 'md'),
          backgroundColor: colors.surface,
          width,
          grow,
          shrink: shrinks,
          opacity: interactive && props.disabled ? 0.45 : pressed.value ? 0.9 : 1,
          ...hostAttrs('MListItem', props, attrs),
          ...(interactive
            ? {
                role: 'button',
                label: listItemLabel(props.title, props.description, props.accessibilityLabel),
                disabled: props.disabled || undefined,
                focusColor: colors.primary,
                onPress: () => {
                  if (!props.disabled) emit('click')
                },
                onPressChange: (value: boolean) => {
                  pressed.value = value
                },
              }
            : {}),
        },
        [
          slots.leading ? h('view', { direction: 'column', shrink: 0 }, slots.leading()) : null,
          h('view', { direction: 'column', width: 0, grow: 1, gap: 4 }, [
            h(MText, { text: props.title, weight: '600' }),
            props.description
              ? h(MText, { text: props.description, variant: 'caption', tone: 'muted' })
              : null,
          ]),
          slots.trailing
            ? h('view', { direction: 'column', shrink: 1, align: 'end' }, slots.trailing())
            : interactive
              ? h(MIcon, { name: 'chevron-right', size: 'sm', tone: 'muted' })
              : null,
        ],
      )
    }
  },
})

export const MAccordion = defineComponent({
  name: 'MAccordion',
  inheritAttrs: false,
  props: accordionProps,
  emits: accordionEmits,
  slots: Object as SlotsType<{ default: AccordionPanelProps }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const host = useDesktopHost()
    const headers = new Map<string, NativeNode>()
    function move(from: AccordionPanelProps['item'], event: KeyEvent) {
      if (event.mod || event.alt) return false
      const target = accordionFocusTarget(props.items, from.value, event.key)
      if (!target) return false
      host.backend.focus(headers.get(choiceKey(target.value)) ?? null)
      return true
    }
    return () => {
      validateAccordion(
        props.items,
        props.modelValue,
        props.multiple,
        props.label,
        props.expandedLabel,
        props.collapsedLabel,
      )
      const { colors } = theme.value
      const space = resolveSpace(theme.value, 'md')
      return h(
        'view',
        {
          ...boxProps(theme.value, props, shrink.value),
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'sm'),
          role: 'group',
          ...hostAttrs('MAccordion', { ...props, accessibilityLabel: props.label }, attrs),
        },
        props.items.map((item) => {
          const key = choiceKey(item.value)
          const expanded = props.modelValue.includes(item.value)
          const unavailable = props.disabled || item.disabled
          return h(
            'view',
            {
              key,
              direction: 'column',
              align: 'stretch',
              radius: resolveRadius(theme.value, 'md'),
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: expanded ? colors.primarySoft : colors.border,
            },
            [
              h(
                'press',
                {
                  ref: (node: unknown) => {
                    if (node) headers.set(key, node as NativeNode)
                    else headers.delete(key)
                  },
                  direction: 'row',
                  align: 'center',
                  gap: space,
                  paddingX: space,
                  paddingY: space,
                  role: 'button',
                  label: `${item.title}, ${expanded ? props.expandedLabel : props.collapsedLabel}`,
                  disabled: unavailable || undefined,
                  opacity: unavailable ? 0.45 : 1,
                  focusColor: colors.primary,
                  onKey: (event: KeyEvent) => move(item, event),
                  onPress: () => {
                    const next = toggleAccordion(
                      item,
                      props.modelValue,
                      props.multiple,
                      props.disabled,
                    )
                    if (next) emit('update:modelValue', next)
                  },
                },
                [
                  item.icon
                    ? h(MIcon, { name: item.icon, tone: expanded ? 'primary' : 'muted' })
                    : null,
                  h('view', { direction: 'column', width: 0, grow: 1, gap: 4 }, [
                    h(MText, { text: item.title, weight: '600' }),
                    item.description
                      ? h(MText, { text: item.description, variant: 'caption', tone: 'muted' })
                      : null,
                  ]),
                  h(MIcon, {
                    name: expanded ? 'chevron-up' : 'chevron-down',
                    size: 'sm',
                    tone: 'muted',
                  }),
                ],
              ),
              h(
                MReveal,
                { show: expanded, paddingX: 'md', paddingY: 'md', gap: 'md' },
                {
                  default: () => [
                    h('view', { height: 1, backgroundColor: colors.border }),
                    ...(slots.default?.({ item }) ?? []),
                  ],
                },
              ),
            ],
          )
        }),
      )
    }
  },
})

export const MTimeline = defineComponent({
  name: 'MTimeline',
  inheritAttrs: false,
  props: timelineProps,
  slots: Object as SlotsType<{
    default?: (scope: { item: TimelineItem; index: number }) => VNode[]
  }>,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const rows = useDesktopRemoval(() => props.items.map((item) => item.key), { focus: true })
    return () => {
      validateTimeline(props.items)
      if (!props.label.trim()) throw new TypeError('Timeline requires a label.')
      const { colors } = theme.value
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          ref: rows,
          role: 'list',
          ...hostAttrs('MTimeline', { id: props.id, accessibilityLabel: props.label }, attrs),
        },
        props.items.length
          ? props.items.map((item, index) => {
              const status = item.status ?? 'complete'
              const tone =
                status === 'error' ? 'danger' : status === 'upcoming' ? 'muted' : 'primary'
              const last = index === props.items.length - 1
              return h(
                'view',
                {
                  key: choiceKey(item.key),
                  direction: 'row',
                  align: 'stretch',
                  gap: resolveSpace(theme.value, 'md'),
                  role: 'listitem',
                },
                [
                  h(
                    'view',
                    {
                      direction: 'column',
                      align: 'center',
                      gap: 4,
                      width: 32,
                      shrink: 0,
                      accessibilityHidden: true,
                    },
                    [
                      h(
                        'view',
                        {
                          layout: 'layers',
                          width: 32,
                          height: 32,
                          radius: 16,
                          backgroundColor:
                            status === 'upcoming' ? colors.surface : colors.primarySoft,
                          borderWidth: status === 'current' ? 2 : 0,
                          borderColor: colors.primary,
                        },
                        [
                          h(MIcon, {
                            name:
                              item.icon ??
                              (status === 'complete'
                                ? 'check'
                                : status === 'error'
                                  ? 'circle-alert'
                                  : 'circle-dot'),
                            size: 16,
                            tone,
                            native: { alignSelf: 'center', justifySelf: 'center' },
                          }),
                        ],
                      ),
                      h('view', {
                        width: 2,
                        grow: 1,
                        minHeight: 24,
                        backgroundColor: last ? undefined : colors.border,
                        opacity: status === 'upcoming' ? 0.3 : 1,
                      }),
                    ],
                  ),
                  h('view', { direction: 'column', width: 0, grow: 1, gap: 8, paddingY: 4 }, [
                    h('view', { direction: 'row', justify: 'between', gap: 8, align: 'start' }, [
                      h('view', { direction: 'column', width: 0, grow: 1 }, [
                        h(MText, { text: item.title, weight: '600' }),
                      ]),
                      item.time
                        ? h(MText, {
                            text: item.time,
                            variant: 'caption',
                            tone: 'muted',
                            shrink: 0,
                          })
                        : null,
                    ]),
                    h('view', { direction: 'row', gap: 4, align: 'center' }, [
                      h('view', {
                        width: 6,
                        height: 6,
                        radius: 3,
                        backgroundColor: colors[tone],
                        accessibilityHidden: true,
                      }),
                      h(MText, {
                        text: props.statusLabels[status],
                        variant: 'caption',
                        tone: status === 'error' ? 'danger' : 'muted',
                      }),
                    ]),
                    item.description ? h(MText, { text: item.description, tone: 'muted' }) : null,
                    ...(slots.default?.({ item, index }) ?? []),
                    h('view', { height: 16, accessibilityHidden: true }),
                  ]),
                ],
              )
            })
          : [h(MText, { text: props.emptyLabel, tone: 'muted' })],
      )
    }
  },
})
