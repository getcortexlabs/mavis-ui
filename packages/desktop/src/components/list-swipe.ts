import { computed, defineComponent, h, nextTick, ref, watch, type SlotsType, type VNode } from 'vue'
import {
  choiceKey,
  deckDecision,
  positiveSize,
  resolveRadius,
  resolveSpace,
  swipeDestination,
  validateActions,
  validateCards,
  type ChoiceValue,
  type SwipeAction,
  type SwipeCard,
  type SwipeDecision,
  type SwipeSide,
} from '@getcortexlabs/mavis-core'
import { swipeActionsProps, swipeDeckProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent } from '../node.js'
import { hostAttrs, shadowValue } from '../style.js'
import { MButton } from './actions.js'
import { ListMenu } from './list-menu.js'
import { MText } from './text.js'

export const MSwipeActions = defineComponent({
  name: 'MSwipeActions',
  inheritAttrs: false,
  props: swipeActionsProps,
  emits: {
    'update:modelValue': (_side: SwipeSide) => true,
    action: (_action: SwipeAction) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const row = useNode()
    const live = ref<number>()
    const menu = ref(false)
    let base = 0
    const direction = () => (props.direction === 'rtl' ? -1 : 1)
    const widths = () => ({
      start: props.start.length * positiveSize(props.actionWidth, 'actionWidth'),
      end: props.end.length * props.actionWidth,
    })
    const offset = () =>
      props.disabled
        ? 0
        : props.modelValue === 'start'
          ? widths().start * direction()
          : props.modelValue === 'end'
            ? -widths().end * direction()
            : 0
    function select(side: SwipeSide) {
      if (!props.disabled) emit('update:modelValue', side)
    }
    function run(action: SwipeAction) {
      if (props.disabled || action.disabled) return
      emit('action', action)
      select(null)
    }
    function dragged(event: DragEvent) {
      if (props.disabled) return
      const { start, end } = widths()
      const [left, right] = direction() === 1 ? [-end, start] : [-start, end]
      if (event.phase === 'start') {
        base = offset()
        live.value = base
      } else if (event.phase === 'move')
        live.value = Math.max(left, Math.min(right, base + event.dx))
      else if (event.phase === 'end') {
        const x = live.value ?? base
        live.value = undefined
        select(swipeDestination(x, 0, start, end, direction()))
      } else live.value = undefined
    }
    return () => {
      validateActions(props.start, props.end)
      const { colors } = theme.value
      const { id, ...rest } = attrs
      const x = live.value ?? offset()
      const leading = direction() === 1 ? 'start' : 'end'
      const group = (side: 'start' | 'end') => {
        const open = !props.disabled && props.modelValue === side
        return h(
          'view',
          {
            key: side,
            direction: 'row',
            align: 'stretch',
            alignSelf: 'stretch',
            justifySelf: side === leading ? 'start' : 'end',
            accessibilityHidden: !open || undefined,
          },
          props[side].map((action) =>
            h(MButton, {
              key: choiceKey(action.value),
              text: action.label,
              icon: action.icon,
              size: 'sm',
              variant: action.destructive ? 'primary' : 'secondary',
              disabled: props.disabled || action.disabled,
              native: {
                width: props.actionWidth,
                minWidth: 0,
                radius: 0,
                paddingX: 4,
                focusable: open ? undefined : false,
                ...(action.destructive ? { backgroundColor: colors.danger } : {}),
              },
              onClick: () => run(action),
            }),
          ),
        )
      }
      const all = [...props.start, ...props.end]
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 4,
          role: 'group',
          ...hostAttrs(
            'MSwipeActions',
            { id: id as string | undefined, accessibilityLabel: props.label },
            rest,
          ),
        },
        [
          h('view', { layout: 'layers', radius: resolveRadius(theme.value, 'lg'), clip: true }, [
            group('start'),
            group('end'),
            h(
              'view',
              {
                ref: row,
                direction: 'column',
                align: 'stretch',
                paddingX: resolveSpace(theme.value, 'md'),
                paddingY: resolveSpace(theme.value, 'md'),
                radius: resolveRadius(theme.value, 'lg'),
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                offsetX: x || undefined,
                cursor: props.disabled ? undefined : 'grab',
                onDrag: dragged,
                onContext: () => {
                  if (!props.disabled && all.length) menu.value = true
                },
              },
              slots.default?.(),
            ),
          ]),
          h('view', { direction: 'row', justify: 'end', gap: 4 }, [
            props.modelValue
              ? h(MButton, {
                  text: props.closeLabel,
                  variant: 'ghost',
                  size: 'sm',
                  disabled: props.disabled,
                  onClick: () => select(null),
                })
              : null,
            h(MButton, {
              text: props.actionsLabel,
              variant: 'ghost',
              size: 'sm',
              disabled: props.disabled || !all.length,
              accessibilityLabel: `${props.actionsLabel}: ${props.label}`,
              onClick: () => {
                menu.value = !menu.value
              },
            }),
          ]),
          h(ListMenu, {
            open: menu.value,
            anchor: () => row.value,
            label: `${props.actionsLabel}: ${props.label}`,
            items: all.map((action) => ({
              value: action.value,
              label: action.label,
              disabled: props.disabled || action.disabled,
            })),
            onSelect: (value: ChoiceValue) => {
              const action = all.find((entry) => entry.value === value)
              if (action) run(action)
            },
            onClose: () => {
              menu.value = false
            },
          }),
        ],
      )
    }
  },
})

export const MSwipeDeck = defineComponent({
  name: 'MSwipeDeck',
  inheritAttrs: false,
  props: swipeDeckProps,
  emits: {
    'update:modelValue': (_id: ChoiceValue | null) => true,
    decide: (_event: { item: SwipeCard; decision: SwipeDecision }) => true,
    undo: () => true,
  },
  slots: Object as SlotsType<{ item?: (scope: { item: SwipeCard; index: number }) => VNode[] }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const card = useNode()
    const lean = ref(0)
    const busy = ref(false)
    const menu = ref(false)
    let revision = 0
    const index = computed(() =>
      validateCards(props.items).findIndex((entry) => entry.id === props.modelValue),
    )
    const item = computed(() => props.items[index.value])
    watch(
      () => [props.modelValue, props.items],
      () => {
        revision++
        busy.value = false
        lean.value = 0
      },
    )
    function rest() {
      const node = card.value
      if (!node) return
      const motion = host.motion(node)
      motion.animate('x', 0, { reducedMotion: true })
      motion.animate('opacity', 1, { reducedMotion: true })
    }
    async function decide(decision: SwipeDecision) {
      const current = item.value
      if (props.disabled || busy.value || !current) return
      busy.value = true
      const token = ++revision
      const node = card.value
      if (node && props.animated && !host.reducedMotion()) {
        const motion = host.motion(node)
        const options = { duration: 220, ease: 'easeIn' as const }
        await Promise.all([
          motion.animate('x', decision === 'accept' ? 340 : -340, options).finished,
          motion.animate('opacity', 0, options).finished,
        ])
      }
      if (token !== revision || props.disabled || item.value?.id !== current.id) return
      emit('decide', { item: current, decision })
      emit('update:modelValue', props.items[index.value + 1]?.id ?? null)
      await nextTick()
      lean.value = 0
      busy.value = false
      rest()
    }
    function undo() {
      if (!props.disabled && !busy.value && props.canUndo) emit('undo')
    }
    function dragged(event: DragEvent) {
      if (props.disabled || busy.value) return
      if (event.phase === 'move') lean.value = event.dx
      else if (event.phase === 'end') {
        const decision = deckDecision(event.dx, 0, props.threshold)
        if (decision) void decide(decision)
        else lean.value = 0
      } else if (event.phase === 'cancel') lean.value = 0
    }
    return () => {
      if (!Number.isFinite(props.height) || props.height < 180)
        throw new RangeError('Swipe deck height must be at least 180.')
      if (!Number.isFinite(props.threshold) || props.threshold <= 0)
        throw new RangeError('Swipe threshold must be positive.')
      const { colors } = theme.value
      const current = item.value
      const unavailable = props.disabled || busy.value || !current
      const stamp = (decision: SwipeDecision) => {
        const amount = Math.min(
          1,
          Math.max(0, (decision === 'accept' ? lean.value : -lean.value) / props.threshold),
        )
        const tone = decision === 'accept' ? 'success' : 'danger'
        return h(
          'view',
          {
            key: decision,
            alignSelf: 'start',
            justifySelf: decision === 'accept' ? 'start' : 'end',
            offsetX: decision === 'accept' ? 24 : -24,
            offsetY: 24,
            paddingX: 8,
            paddingY: 8,
            radius: resolveRadius(theme.value, 'md'),
            borderWidth: 3,
            borderColor: colors[tone],
            opacity: amount,
            passthrough: true,
            accessibilityHidden: true,
          },
          [
            h(MText, {
              text: (decision === 'accept' ? props.acceptLabel : props.rejectLabel).toUpperCase(),
              variant: 'heading',
              weight: '800',
              tone,
            }),
          ],
        )
      }
      const back = (depth: number) =>
        h('view', { key: `back-${depth}`, paddingX: depth * 8, offsetY: depth * 6 }, [
          h('view', {
            height: props.height,
            radius: resolveRadius(theme.value, 'lg'),
            backgroundColor: depth === 1 ? colors.primarySoft : colors.elevated,
            accessibilityHidden: true,
          }),
        ])
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 16,
          role: 'group',
          ...hostAttrs('MSwipeDeck', { id: props.id, accessibilityLabel: props.label }, attrs),
        },
        [
          h(MText, { text: props.label, variant: 'heading' }),
          h(
            'view',
            { layout: 'layers', height: props.height + 20, clip: true },
            current
              ? [
                  ...[2, 1]
                    .filter((depth) => props.items[index.value + depth])
                    .map((depth) => back(depth)),
                  h(
                    'view',
                    {
                      key: 'active',
                      ref: card,
                      identifier: props.id ? `${props.id}-card` : undefined,
                      direction: 'column',
                      align: 'stretch',
                      alignSelf: 'start',
                      gap: 16,
                      height: props.height,
                      paddingX: 24,
                      paddingY: 24,
                      radius: resolveRadius(theme.value, 'lg'),
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.border,
                      shadow: shadowValue(theme.value.elevation.sm),
                      clip: true,
                      offsetX: lean.value || undefined,
                      cursor: props.disabled ? undefined : 'grab',
                      label: current.title,
                      onDrag: dragged,
                      onContext: () => {
                        if (!props.disabled) menu.value = true
                      },
                    },
                    slots.item?.({ item: current, index: index.value }) ?? [
                      current.image
                        ? h('image', {
                            source: current.image,
                            fit: 'cover',
                            height: Math.max(80, props.height - 180),
                            radius: resolveRadius(theme.value, 'md'),
                            accessibilityHidden: true,
                          })
                        : null,
                      h(MText, { text: current.title, variant: 'title' }),
                      current.description
                        ? h(MText, { text: current.description, tone: 'muted' })
                        : null,
                    ],
                  ),
                  ...(props.animated ? (['accept', 'reject'] as const).map(stamp) : []),
                ]
              : [
                  h('view', { alignSelf: 'center', justifySelf: 'center' }, [
                    h(MText, { text: props.emptyLabel, variant: 'heading' }),
                  ]),
                ],
          ),
          h('view', { direction: 'row', gap: 8, wrap: true }, [
            h(MButton, {
              text: props.rejectLabel,
              icon: 'x',
              variant: 'secondary',
              disabled: unavailable,
              onClick: () => void decide('reject'),
            }),
            h(MButton, {
              text: props.acceptLabel,
              icon: 'check',
              disabled: unavailable,
              onClick: () => void decide('accept'),
            }),
            h(MButton, {
              text: props.undoLabel,
              icon: 'undo-2',
              variant: 'ghost',
              disabled: props.disabled || busy.value || !props.canUndo,
              onClick: undo,
            }),
          ]),
          h('view', { role: 'status', label: current ? undefined : props.emptyLabel }, [
            h(MText, {
              text: current
                ? `${index.value + 1} / ${props.items.length} · ${current.title}`
                : props.emptyLabel,
              variant: 'caption',
            }),
          ]),
          h(ListMenu, {
            open: menu.value,
            anchor: () => card.value,
            label: props.label,
            items: [
              { value: 'reject', label: props.rejectLabel, disabled: unavailable },
              { value: 'accept', label: props.acceptLabel, disabled: unavailable },
              {
                value: 'undo',
                label: props.undoLabel,
                disabled: props.disabled || busy.value || !props.canUndo,
              },
            ],
            onSelect: (value: ChoiceValue) => {
              if (value === 'undo') undo()
              else void decide(value as SwipeDecision)
            },
            onClose: () => {
              menu.value = false
            },
          }),
        ],
      )
    }
  },
})
