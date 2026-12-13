import {
  defineComponent,
  h,
  markRaw,
  mergeProps,
  nextTick,
  onScopeDispose,
  ref,
  watch,
  type Component,
} from '@vue/runtime-core'
import { componentMotion, momentStagger } from '../motion.js'
import { attachMotionDrag, createMotionSurface, type MotionSurface } from '../experimental.js'
import { swipeReveal, swipeRevealPose } from '../gesture-motion.js'
import { useComponentMoment } from './component-motion.js'
import { choiceKey } from '../choice.js'
import {
  positiveSize,
  swipeDestination,
  validateActions,
  type SwipeAction,
  type SwipeSide,
} from '../interactive.js'
import { swipeActionsProps } from './interactive-props.js'
import { useMavisTheme } from './theme.js'
import { useTouchPrediction } from './touch-prediction.js'

export function createSwipeActions(
  ui: {
    Box: Component
    Column: Component
    Row: Component
    Text: Component
    Button: Component
    Menu: Component
  },
  platform: 'web' | 'native',
) {
  const ActionBeat = defineComponent({
    name: 'MSwipeActionBeat',
    props: { open: Boolean, index: { type: Number, default: 0 } },
    setup(props, { slots }) {
      const { theme } = useMavisTheme()
      const { surface, play } = useComponentMoment()
      watch(
        () => props.open,
        (open, was) => {
          if (open && !was)
            void nextTick(() => play('bump', momentStagger(theme.value, props.index)))
        },
        { flush: 'post' },
      )
      return () => h(ui.Box, { motionSurface: surface }, () => slots.default?.())
    },
  })
  return defineComponent({
    name: 'MSwipeActions',
    inheritAttrs: false,
    props: swipeActionsProps,
    emits: {
      'update:modelValue': (_side: SwipeSide) => true,
      action: (_action: SwipeAction) => true,
    },
    setup(props, { attrs, slots, emit }) {
      const { theme } = useMavisTheme()
      const predict = useTouchPrediction()
      const surface = markRaw(createMotionSurface())
      const groups: Record<'start' | 'end', MotionSurface> = {
        start: markRaw(createMotionSurface()),
        end: markRaw(createMotionSurface()),
      }
      const menuOpen = ref(false)
      const widths = () => ({
        start: props.start.length * props.actionWidth,
        end: props.end.length * props.actionWidth,
      })
      const uncover = (x: number) => {
        const { start, end } = widths()
        const amount = swipeReveal(x, start, end, direction())
        for (const side of ['start', 'end'] as const)
          if (groups[side].available) groups[side].set(swipeRevealPose(amount[side]))
      }
      const reveal = () => {
        for (const side of ['start', 'end'] as const)
          if (groups[side].available)
            groups[side].animate(
              swipeRevealPose(!props.disabled && props.modelValue === side ? 1 : 0),
              componentMotion(theme.value, 'selection'),
            )
      }
      for (const side of ['start', 'end'] as const)
        onScopeDispose(
          groups[side].use((owner) => {
            owner.set(swipeRevealPose(!props.disabled && props.modelValue === side ? 1 : 0))
          }),
        )
      const direction = () => (props.direction === 'rtl' ? -1 : 1)
      const offset = () =>
        props.disabled
          ? 0
          : props.modelValue === 'start'
            ? props.start.length * props.actionWidth * direction()
            : props.modelValue === 'end'
              ? -props.end.length * props.actionWidth * direction()
              : 0
      const settle = () => {
        if (surface.available)
          surface.animate(
            { x: offset() },
            {
              ...componentMotion(theme.value, 'selection'),
              ...(platform === 'native' && props.modelValue ? { haptic: 'light' as const } : {}),
            },
          )
        reveal()
      }
      const select = (side: SwipeSide) => {
        if (props.disabled) return
        emit('update:modelValue', side)
        void nextTick(settle)
      }
      onScopeDispose(
        surface.use((owner) => {
          let release = () => {}
          const stop = watch(
            () => [
              props.start.length,
              props.end.length,
              props.actionWidth,
              props.direction,
              props.disabled,
              props.gesture,
            ],
            () => {
              release()
              owner.set({ x: offset() })
              uncover(offset())
              if (props.disabled) return
              const start = props.start.length * positiveSize(props.actionWidth, 'actionWidth'),
                end = props.end.length * props.actionWidth
              const control = owner.drag({
                axis: 'x',
                predict,
                bounds: {
                  left: direction() === 1 ? -end : -start,
                  right: direction() === 1 ? start : end,
                },
                onMove: (event) => uncover(event.x),
                onRelease: (event) =>
                  select(swipeDestination(event.x, event.velocityX, start, end, direction())),
              })
              const detach = attachMotionDrag(props.gesture, control)
              release = () => {
                detach()
                control.dispose()
              }
            },
            { immediate: true },
          )
          return () => {
            stop()
            release()
          }
        }),
      )
      watch(() => props.modelValue, settle, { flush: 'post' })
      function run(action: SwipeAction) {
        if (props.disabled || action.disabled) return
        emit('action', action)
        select(null)
      }
      const actions = (side: 'start' | 'end') =>
        h(
          ui.Box,
          {
            motionSurface: groups[side],
            ...(platform === 'web'
              ? {
                  inert: props.disabled || props.modelValue !== side ? true : undefined,
                  style: {
                    gridArea: '1 / 1',
                    alignSelf: 'stretch',
                    justifySelf: (side === 'start') === (direction() === 1) ? 'start' : 'end',
                  },
                }
              : {
                  width: props[side].length * props.actionWidth,
                  horizontalAlignment:
                    (side === 'start') === (direction() === 1) ? 'left' : 'right',
                  accessibilityHidden: props.disabled || props.modelValue !== side,
                }),
          },
          () =>
            h(ui.Row, { gap: 'none', justify: side === 'start' ? 'start' : 'end' }, () =>
              props[side].map((action, index) =>
                h(
                  ActionBeat,
                  {
                    key: choiceKey(action.value),
                    open: !props.disabled && props.modelValue === side,
                    index: side === 'start' ? props.start.length - 1 - index : index,
                  },
                  () =>
                    h(ui.Button, {
                      text: action.label,
                      icon: action.icon,
                      size: 'sm',
                      style:
                        platform === 'web'
                          ? {
                              width: `${props.actionWidth}px`,
                              minWidth: 0,
                              paddingInline: '4px',
                              flexWrap: 'wrap',
                              gap: '2px 4px',
                            }
                          : {
                              width: props.actionWidth,
                              minWidth: 0,
                              paddingLeft: 4,
                              paddingRight: 4,
                            },
                      variant: 'secondary',
                      disabled: props.disabled || action.disabled,
                      onClick: () => run(action),
                    }),
                ),
              ),
            ),
        )
      return () => {
        validateActions(props.start, props.end)
        return h(
          ui.Column,
          mergeProps(attrs, {
            gap: 'xs',
            ...(platform === 'web'
              ? {
                  class: 'm-swipe-actions',
                  role: 'group',
                  'aria-label': props.label,
                  onKeydown: (event: KeyboardEvent) => {
                    if (event.key === 'Escape') {
                      event.preventDefault()
                      select(null)
                    }
                  },
                }
              : { accessibilityLabel: props.label }),
          }),
          () => [
            h(
              ui.Box,
              {
                radius: 'lg',
                ...(platform === 'web'
                  ? { style: { overflow: 'clip', isolation: 'isolate' } }
                  : { clipToBounds: true }),
              },
              () => [
                actions('start'),
                actions('end'),
                h(
                  ui.Box,
                  {
                    motionSurface: surface,
                    padding: 'md',
                    radius: 'lg',
                    backgroundColor: theme.value.colors.surface,
                    ...(platform === 'web'
                      ? {
                          style: {
                            gridArea: '1 / 1',
                            zIndex: 1,
                            touchAction: 'pan-y',
                            userSelect: 'none',
                            minWidth: 0,
                            border: `1px solid ${theme.value.colors.border}`,
                          },
                        }
                      : {}),
                  },
                  () => slots.default?.(),
                ),
              ],
            ),
            h(ui.Row, { justify: 'end', gap: 'xs' }, () => [
              props.modelValue
                ? h(ui.Button, {
                    text: props.closeLabel,
                    variant: 'ghost',
                    disabled: props.disabled,
                    onClick: () => select(null),
                  })
                : null,
              h(ui.Menu, {
                open: menuOpen.value,
                'onUpdate:open': (open: boolean) => {
                  menuOpen.value = open
                },
                label: `${props.actionsLabel}: ${props.label}`,
                triggerLabel: props.actionsLabel,
                disabled: props.disabled,
                items: [...props.start, ...props.end],
                onSelect: (value: string | number) => {
                  const action = [...props.start, ...props.end].find((a) => a.value === value)
                  if (action) run(action)
                },
              }),
            ]),
          ],
        )
      }
    },
  })
}
