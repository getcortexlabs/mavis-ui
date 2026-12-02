import { defineComponent, h, onBeforeUnmount, onDeactivated, ref, shallowRef, watch } from 'vue'
import { tooltipProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { NativeNode } from '../node.js'
import { familyOf, shadowValue } from '../style.js'
import { MButton } from './actions.js'
import { Anchored } from './anchored.js'
import { useKeyboardFocus } from './status-motion.js'

/**
 * Help beside an information button. It opens after the delay while the pointer is over the
 * button, at once when the button takes the keyboard or is clicked, and never takes the keyboard
 * itself. Escape closes it.
 */
export const MTooltip = defineComponent({
  name: 'MTooltip',
  inheritAttrs: false,
  props: tooltipProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const trigger = shallowRef<{ $el?: NativeNode }>()
    const panel = useNode()
    const open = ref(false)
    let hovered = false
    let over = false
    let focused = false
    let suppressed = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const anchor = () => trigger.value?.$el
    function clearTimer() {
      clearTimeout(timer)
      timer = undefined
    }
    function close() {
      clearTimer()
      open.value = false
    }
    function show(delay = 0) {
      clearTimer()
      if (props.disabled || suppressed) return
      if (delay)
        timer = setTimeout(() => {
          open.value = true
        }, delay)
      else open.value = true
    }
    function leave() {
      clearTimer()
      if (!hovered && !over && !focused) timer = setTimeout(close, 120)
    }
    useKeyboardFocus((node) => {
      const inside = node !== null && node === anchor()
      if (inside === focused) return
      focused = inside
      if (inside) {
        suppressed = false
        show()
      } else leave()
    })
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled) close()
      },
    )
    watch(
      panel,
      (node) => {
        if (!node) return
        const motion = host.motion(node)
        const { motion: tokens } = theme.value
        motion.animate('opacity', 0, { reducedMotion: true })
        host.afterLayout(() => {
          motion.animate('opacity', 1, {
            duration: tokens.enterDuration,
            ease: tokens.ease,
            reducedMotion: host.reducedMotion(),
          })
        })
      },
      { flush: 'post' },
    )
    onDeactivated(() => {
      close()
      hovered = over = focused = suppressed = false
    })
    onBeforeUnmount(clearTimer)
    return () => {
      if (!props.text.trim() || !props.triggerLabel.trim())
        throw new TypeError('Tooltip requires text and a trigger label.')
      if (!Number.isFinite(props.delay) || props.delay < 0)
        throw new RangeError('Tooltip delay must be nonnegative and finite.')
      const { colors, elevation } = theme.value
      const own = attrs.native as Record<string, unknown> | undefined
      return [
        h(MButton, {
          ...attrs,
          ref: trigger,
          icon: props.icon,
          variant: props.variant,
          disabled: props.disabled,
          accessibilityLabel: props.triggerLabel,
          native: {
            ...own,
            onHover: (inside: boolean) => {
              hovered = inside
              if (inside) {
                suppressed = false
                show(props.delay)
              } else {
                if (!focused) suppressed = false
                leave()
              }
            },
          },
          onClick: () => {
            if (props.disabled) return
            if (open.value) {
              suppressed = true
              close()
            } else {
              suppressed = false
              show()
            }
          },
        }),
        h(
          Anchored,
          {
            open: open.value && !props.disabled,
            anchor,
            placement: props.placement,
            trap: false,
            modal: false,
            identifier: props.id,
            label: props.text,
            onDismiss: () => {
              suppressed = true
              close()
            },
          },
          {
            default: ({ available }: { available: { width: number } }) =>
              h(
                'view',
                {
                  ref: panel,
                  paddingX: theme.value.space.sm,
                  paddingY: theme.value.space.sm,
                  maxWidth: Math.min(300, available.width),
                  radius: theme.value.radius.md,
                  backgroundColor: colors.text,
                  shadow: shadowValue(elevation.md),
                  onHover: (inside: boolean) => {
                    over = inside
                    if (inside) clearTimer()
                    else leave()
                  },
                },
                [
                  h('text', {
                    text: props.text,
                    fontSize: 13,
                    lineHeight: 1.5,
                    fontFamily: familyOf(theme.value, host.backend.target),
                    color: colors.background,
                    accessibilityHidden: true,
                  }),
                ],
              ),
          },
        ),
      ]
    }
  },
})
