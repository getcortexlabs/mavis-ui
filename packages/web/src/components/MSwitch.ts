import { ChoicePaintSurface } from './ChoicePaint.js'
import { fontFamily, momentMotion } from '@getcortexlabs/mavis-core'
import { defineComponent, h, mergeProps, ref, useId, watch } from 'vue'
import { useConnectedMotion } from '../connected-motion.js'
import { useMotionContext } from '../motion-context.js'
import {
  useButtonAction,
  switchProps,
  switchEmits,
  useMavisTheme,
  useLayoutShrink,
} from '@getcortexlabs/mavis-core/vue'
import { nonNegative, resolveDimension } from '@getcortexlabs/mavis-core'
import { length, webAttrs } from '../style.js'

export const MSwitch = defineComponent({
  name: 'MSwitch',
  inheritAttrs: false,
  props: switchProps,
  emits: switchEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const labelId = `m-switch-${useId()}`
    const knob = ref<HTMLElement>()
    const held = ref(false)
    const dragged = ref<number | null>(null)
    const travel = 20
    let origin = 0
    let from = 0
    let moved = false
    let swallow = false
    let direction = 1
    // The resting place stays in CSS, so SSR and RTL need no script. Jolt only carries the
    // thumb from where it was to where layout now puts it, plus the squash while it is held.
    useConnectedMotion(knob, useMotionContext(), (runtime, target) => {
      const view = target.ownerDocument.defaultView!
      runtime.set(target, { x: 0, scaleX: 1, scaleY: 1 })
      const geometry = runtime.observeGeometry(target)
      let playback: ReturnType<typeof runtime.animate> | undefined
      let carried = 0
      const capture = watch(
        () => props.modelValue,
        () => {
          carried = new view.DOMMatrix(view.getComputedStyle(target).transform).m41
        },
        { flush: 'pre' },
      )
      const follow = watch(
        () => [props.modelValue, held.value, dragged.value] as const,
        ([value, pressing, position], [was]) => {
          direction = view.getComputedStyle(target).direction === 'rtl' ? -1 : 1
          const rest = value ? 1 : 0
          const x =
            position !== null
              ? direction * (position - rest) * travel
              : pressing
                ? direction * (rest ? -2.6 : 2.6)
                : 0
          const pose = { scaleX: pressing ? 1.22 : 1, scaleY: pressing ? 0.94 : 1 }
          const settle = momentMotion(theme.value, 'pop').transition
          playback =
            value === was
              ? runtime.animate(
                  target,
                  { x, ...pose },
                  position === null ? settle : { type: 'spring', duration: 120, bounce: 0 },
                )
              : runtime.animate(
                  target,
                  { x: [carried - direction * (rest - (was ? 1 : 0)) * travel, x], ...pose },
                  settle,
                )
        },
        { flush: 'post' },
      )
      return () => {
        capture()
        follow()
        playback?.stop()
        runtime.release(target)
        geometry.dispose()
      }
    })
    function release() {
      held.value = false
      dragged.value = null
    }
    return () => {
      const { colors, space, typography, radius } = theme.value
      return h(
        'button',
        mergeProps(
          {
            class: 'm-switch',
            style: {
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: `${space.md}px`,
              boxSizing: 'border-box',
              minWidth: 0,
              minHeight: '48px',
              padding: `${space.sm}px 0`,
              border: 0,
              borderRadius: `${radius.sm}px`,
              margin: 0,
              background: 'transparent',
              color: colors.text,
              textAlign: 'start',
              fontFamily: fontFamily(theme.value.typography.body.fontFamily, 'web'),
              fontSize: `${typography.body.fontSize}px`,
              lineHeight: 1.5,
              opacity: props.disabled ? 0.45 : 1,
              flexGrow: nonNegative(props.grow, 'grow'),
              flexShrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
              width: length(resolveDimension(props.width)),
              '--m-focus': colors.primary,
              '--m-switch-track': props.modelValue ? colors.primary : colors.muted,
              '--m-switch-thumb': props.modelValue ? colors.onPrimary : colors.surface,
            },
          },
          webAttrs({ ...attrs, id: props.id, accessibilityHidden: props.accessibilityHidden }),
          {
            type: 'button',
            role: 'switch',
            disabled: props.disabled,
            'aria-checked': props.modelValue,
            'aria-labelledby': labelId,
            'aria-describedby': props.helperText ? `${labelId}-help` : undefined,
            onPointerdown: (event: PointerEvent) => {
              if (props.disabled || event.button !== 0) return
              held.value = true
              moved = false
              swallow = false
              origin = event.clientX
              from = props.modelValue ? 1 : 0
              ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
            },
            onPointermove: (event: PointerEvent) => {
              if (!held.value) return
              const distance = (event.clientX - origin) * direction
              if (!moved && Math.abs(distance) < 4) return
              moved = true
              dragged.value = Math.min(1, Math.max(0, from + distance / travel))
            },
            onPointerup: () => {
              if (!held.value) return
              const position = dragged.value
              release()
              if (!moved || position === null) return
              swallow = true
              const next = position > 0.5
              if (next !== props.modelValue) emit('update:modelValue', next)
            },
            onPointercancel: release,
            onBlur: release,
            onClick: () => {
              if (swallow) {
                swallow = false
                return
              }
              if (!props.disabled) emit('update:modelValue', !props.modelValue)
            },
          },
        ),
        [
          h(
            'span',
            {
              style: {
                flex: '1 1 min-content',
                minWidth: 0,
                overflowWrap: 'break-word',
                maxWidth: '100%',
              },
            },
            [
              h('span', { id: labelId, style: { display: 'block', fontWeight: 600 } }, props.label),
              props.helperText
                ? h(
                    'span',
                    {
                      id: `${labelId}-help`,
                      style: {
                        display: 'block',
                        marginTop: `${space.xs}px`,
                        color: colors.muted,
                        fontSize: `${typography.caption.fontSize}px`,
                        fontWeight: 'normal',
                      },
                    },
                    props.helperText,
                  )
                : null,
            ],
          ),
          h(
            ChoicePaintSurface,
            {
              class: 'm-switch-track',
              paint: { backgroundColor: props.modelValue ? colors.primary : colors.muted },
            },
            () => [
              h(ChoicePaintSurface, {
                class: 'm-switch-thumb',
                ref: (surface) => {
                  knob.value = (surface as { $el?: HTMLElement } | null)?.$el
                },
                paint: { backgroundColor: props.modelValue ? colors.onPrimary : colors.surface },
              }),
            ],
          ),
        ],
      )
    }
  },
})
