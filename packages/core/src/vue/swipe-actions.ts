import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onScopeDispose,
  ref,
  watch,
  type Component,
} from '@vue/runtime-core'
import { componentMotion, momentStagger } from '../motion.js'
import { attachMotionDrag, type MotionSurface, type MotionValue } from '../experimental.js'
import { swipeRevealPose } from '../gesture-motion.js'
import { componentSurface, createComponentRegion, useComponentMoment } from './component-motion.js'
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
    onOpen?: (surface: MotionSurface) => void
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
      const motionRegion = platform === 'web' ? createComponentRegion() : undefined
      const context = {}
      const surface = componentSurface(context)
      const groups: Record<'start' | 'end', MotionSurface> = {
        start: componentSurface(context),
        end: componentSurface(context),
      }
      const menuOpen = ref(false)
      let position: MotionValue | undefined
      const direction = () => (props.direction === 'rtl' ? -1 : 1)
      const offset = () =>
        props.disabled
          ? 0
          : props.modelValue === 'start'
            ? props.start.length * props.actionWidth * direction()
            : props.modelValue === 'end'
              ? -props.end.length * props.actionWidth * direction()
              : 0
      const settle = (feedback = true) => {
        if (!surface.available || !position || position.disposed) return
        surface.animateValue(position, offset(), componentMotion(theme.value, 'selection'))
        if (feedback && props.modelValue) ui.onOpen?.(surface)
      }
      const select = (side: SwipeSide) => {
        if (props.disabled) return
        // The watcher owns accepted changes. A rejected request still returns to the controlled pose.
        const previous = props.modelValue
        emit('update:modelValue', side)
        void nextTick(() => {
          if (props.modelValue === previous) settle()
        })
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
              const start = props.start.length * positiveSize(props.actionWidth, 'actionWidth'),
                end = props.end.length * props.actionWidth
              const x = (position = owner.motionValue(offset()))
              owner.bind({ x })
              // Bind the action groups once. Their layout width remains the entire hit target.
              const remove = (['start', 'end'] as const).map((side) => {
                const distance = (side === 'start' ? start : -end) * direction()
                return groups[side].use((group) => {
                  if (!distance) {
                    group.set(swipeRevealPose(0))
                    return
                  }
                  const range = distance > 0 ? [0, distance] : [distance, 0]
                  const from = swipeRevealPose(distance > 0 ? 0 : 1)
                  const to = swipeRevealPose(distance > 0 ? 1 : 0)
                  const opacity = x.to(range, [from.opacity, to.opacity])
                  const scale = x.to(range, [from.scale, to.scale])
                  group.bind({ opacity, scale })
                  return () => {
                    opacity.dispose()
                    scale.dispose()
                  }
                })
              })
              release = () => {
                for (const stop of remove) stop()
                x.dispose()
                position = undefined
              }
              if (props.disabled) return
              const control = owner.drag({
                axis: 'x',
                predict,
                bounds: {
                  left: direction() === 1 ? -end : -start,
                  right: direction() === 1 ? start : end,
                },
                value: x,
                onCancel: () => {
                  void nextTick(() => {
                    if (position === x && !control.disposed && !control.dragging) settle(false)
                  })
                },
                onRelease: (event) =>
                  select(swipeDestination(event.x, event.velocityX, start, end, direction())),
              })
              const detach = attachMotionDrag(props.gesture, control)
              const unbind = release
              release = () => {
                detach()
                control.dispose()
                unbind()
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
      watch(
        () => props.modelValue,
        () => settle(),
        { flush: 'post' },
      )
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
            accessibilityHidden: props.disabled || props.modelValue !== side,
            ...(platform === 'web'
              ? {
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
                motionRegion,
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
