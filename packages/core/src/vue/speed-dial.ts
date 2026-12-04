import {
  defineComponent,
  h,
  markRaw,
  mergeProps,
  onScopeDispose,
  provide,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { dialOrder } from '../gesture-motion.js'
import { createMotionSurface } from '../experimental.js'
import { uniqueActions, type SpeedDialAction } from '../screen-components.js'
import { speedDialProps } from './screen-component-props.js'
import type { ChoiceValue } from '../choice.js'
import { useMavisTheme } from './theme.js'
import { componentMotion, momentStagger } from '../motion.js'
import { createTurn, popoverTriggerGlyph } from './replacement.js'

export function createSpeedDial(ui: {
  GlassPopover: Component
  useGlass: (
    material: () => import('../theme/types.js').ChromeMaterial | undefined,
  ) => () => boolean
  Popover: Component
  Column: Component
  Box: Component
  Button: Component
  Icon: Component
}) {
  const Turn = createTurn(ui)
  const Action = defineComponent({
    props: {
      index: { type: Number, required: true },
      count: { type: Number, required: true },
      direction: String as PropType<'up' | 'down'>,
    },
    setup(props, { slots }) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      onScopeDispose(
        surface.use((owner) => {
          const motion = theme.value.motion
          const rank = dialOrder(props.index, props.count, props.direction)
          const delay = momentStagger(theme.value, rank)
          // The first action receives focus as the panel opens, so it only fades in.
          const playback =
            props.index === 0
              ? owner.animate(
                  { opacity: [0, 1] },
                  { ...componentMotion(theme.value, 'overlay'), ...(delay ? { delay } : {}) },
                )
              : owner.animate(
                  {
                    opacity: [0, 1],
                    y: [(props.direction === 'up' ? 1 : -1) * (14 + rank * 6), 0],
                    scale: [0.7, 1],
                  },
                  {
                    type: 'spring',
                    duration: motion.releaseDuration,
                    bounce: Math.min(0.5, motion.releaseBounce * 1.2),
                    ...(delay ? { delay } : {}),
                  },
                )
          return () => playback.stop()
        }),
      )
      return () => h(ui.Box, { motionSurface: surface }, slots)
    },
  })
  return defineComponent({
    name: 'MSpeedDial',
    inheritAttrs: false,
    props: speedDialProps,
    emits: {
      'update:open': (_v: boolean) => true,
      select: (_v: ChoiceValue, _a: SpeedDialAction) => true,
      close: (_reason: string) => true,
    },
    setup(props, { attrs, emit }) {
      const glass = ui.useGlass(() => props.material)
      const actionButton = (action: SpeedDialAction) =>
        h(ui.Button, {
          key: `${typeof action.value}:${action.value}`,
          text: action.label,
          icon: action.icon,
          variant: 'ghost',
          disabled: props.disabled || action.disabled,
          onClick: () => {
            if (!props.disabled && !action.disabled) {
              emit('select', action.value, action)
              emit('update:open', false)
            }
          },
        })
      const closeButton = () =>
        h(ui.Button, {
          text: props.closeLabel,
          variant: 'ghost',
          size: 'sm',
          onClick: () => {
            emit('update:open', false)
            emit('close', 'action')
          },
        })
      // The trigger's plus turns into the close mark and back.
      provide(popoverTriggerGlyph, () =>
        h(
          Turn,
          { value: props.open ? 'x' : props.icon },
          {
            default: ({ value }: { value: string }) =>
              h(ui.Icon, { name: value, size: 'md', tone: glass() ? 'text' : 'onPrimary' }),
          },
        ),
      )
      return () =>
        h(
          glass() ? ui.GlassPopover : ui.Popover,
          mergeProps(attrs, {
            id: props.id,
            label: props.label,
            triggerLabel: props.label,
            icon: props.open ? 'x' : props.icon,
            variant: 'primary',
            open: props.open,
            disabled: props.disabled,
            placement: props.direction === 'up' ? 'top-end' : 'bottom-end',
            width: 260,
            padding: 'sm',
            'onUpdate:open': (v: boolean) => emit('update:open', v),
            onClose: (reason: string) => emit('close', reason),
          }),
          {
            default: () =>
              glass()
                ? [...uniqueActions(props.actions).map(actionButton), closeButton()]
                : h(
                    ui.Column,
                    { gap: 'xs' },
                    {
                      default: () => [
                        ...uniqueActions(props.actions).map((action, index) =>
                          h(
                            Action,
                            {
                              key: `${typeof action.value}:${action.value}`,
                              index,
                              count: props.actions.length,
                              direction: props.direction,
                            },
                            {
                              default: () => actionButton(action),
                            },
                          ),
                        ),
                        closeButton(),
                      ],
                    },
                  ),
          },
        )
    },
  })
}
