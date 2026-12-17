import { useIconContent } from '../icons.js'
import {
  defineAsyncComponent,
  defineComponent,
  h,
  mergeProps,
  onUpdated,
  watch,
  type VNode,
  type SlotsType,
} from 'vue'
import {
  useButtonAction,
  buttonProps,
  buttonContent,
  ButtonAdornment,
  useMavisTheme,
  useNavigationOptions,
  actionEmits,
  textContent,
  useLayoutShrink,
  viewAttrs,
} from '@getcortexlabs/mavis-core/vue'
import {
  fontFamily,
  resolveRadius,
  shadowStyle,
  nonNegative,
  iconSizes,
  checkIconOnly,
  buttonIconPose,
  componentMotion,
  pressMotion,
  type IconName,
} from '@getcortexlabs/mavis-core'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { webAttrs } from '../style.js'
import { usePressFeedback } from '../motion.js'
import { navigationAttrs } from '../navigation.js'
import type { animateSize } from '@rafaelaugusto/jolt/web/layout'

const LoadingDecoration = /* @__PURE__ */ defineAsyncComponent(() =>
  import('./LoadingDecoration.js').then((module) => module.LoadingDecoration),
)

// Keep the exact same control for internal text actions without importing the
// Lucide catalog in consumers that never render an icon.
export const MButton = /* @__PURE__ */ createButton(useIconContent)
export const TextButton = /* @__PURE__ */ createButton()

function createButton(icons?: typeof useIconContent) {
  return defineComponent({
    name: 'MButton',
    inheritAttrs: false,
    props: buttonProps,
    emits: actionEmits,
    slots: Object as SlotsType<{
      default?: () => VNode[]
      leading?: () => VNode[]
      trailing?: () => VNode[]
    }>,
    setup(props, { attrs, slots, emit }) {
      useButtonAction()
      const { theme } = useMavisTheme()
      const navigation = useNavigationOptions(props)
      const renderIcon = icons?.()
      const enabled = () => !props.disabled && !props.loading
      let stage: { runtime: WebRuntime; host: HTMLElement; owned: Set<HTMLElement> } | undefined
      let before: ReturnType<typeof measure> | undefined
      let resizing: ReturnType<typeof animateSize> | undefined
      let sized = false
      let resizeGeneration = 0
      // A button that has loaded once keeps its label in an element, so both directions animate.
      let labelled = props.loading
      const lifecycle = usePressFeedback(enabled, theme, () => props.motionSurface, undefined, {
        light: () => ({ className: 'm-button-glow' }),
        onState(state, runtime, host) {
          const owned = stage?.owned
          if (!owned) return
          const press = pressMotion(theme.value.motion)
          for (const icon of owned)
            if (!icon.isConnected) {
              runtime.release(icon)
              owned.delete(icon)
            }
          for (const icon of host.querySelectorAll<HTMLElement>(':scope > [data-m-icon]')) {
            owned.add(icon)
            runtime.animate(
              icon,
              buttonIconPose(icon.dataset.mIcon as IconName, state),
              state === 'press' ? press.pressed[1] : press.released[1],
            )
          }
        },
        onAttach(runtime, host) {
          const owned = new Set<HTMLElement>()
          stage = { runtime, host, owned }
          return () => {
            stage = undefined
            before = undefined
            resizing?.stop({ restore: true })
            release(host)
            for (const element of owned) {
              runtime.release(element)
              if (element.classList.contains('m-button-ghost')) element.remove()
            }
            owned.clear()
          }
        },
      })
      const shrink = useLayoutShrink()
      function measure(host: HTMLElement) {
        const view = host.ownerDocument.defaultView!
        const box = host.getBoundingClientRect()
        const scale = host.offsetWidth ? box.width / host.offsetWidth : 0
        const label =
          host.querySelector(':scope > .m-button-label') ??
          [...host.childNodes].find((node) => node.nodeType === 3 && node.textContent?.trim())
        const range = host.ownerDocument.createRange()
        if (label) range.selectNodeContents(label)
        const text = label ? range.getBoundingClientRect() : undefined
        return {
          width: parseFloat(view.getComputedStyle(host).width),
          label:
            text?.width && scale
              ? {
                  text: label!.textContent ?? '',
                  x: (text.left + text.width / 2 - box.left - box.width / 2) / scale,
                  y: (text.top + text.height / 2 - box.top - box.height / 2) / scale,
                  width: text.width / scale,
                  height: text.height / scale,
                }
              : undefined,
        }
      }
      /** The outgoing label leaves as a copy while the new one arrives and the width follows. */
      function handOver(from: NonNullable<typeof before>) {
        if (!stage) return
        const { runtime, host, owned } = stage
        const motion = theme.value.motion
        const view = host.ownerDocument.defaultView!
        const label = host.querySelector<HTMLElement>(':scope > .m-button-label')
        if (from.label && from.label.text !== (label?.textContent ?? '')) {
          const ghost = host.ownerDocument.createElement('span')
          ghost.className = 'm-button-ghost'
          ghost.setAttribute('aria-hidden', 'true')
          ghost.dataset.label = from.label.text
          ghost.style.left = `calc(50% + ${from.label.x - from.label.width / 2}px)`
          ghost.style.top = `calc(50% + ${from.label.y - from.label.height / 2}px)`
          ghost.style.width = `${from.label.width}px`
          ghost.style.minHeight = `${from.label.height}px`
          host.append(ghost)
          owned.add(ghost)
          const leave = runtime.animate(
            ghost,
            { opacity: [1, 0], y: [0, -motion.enterOffset] },
            { duration: motion.exitDuration * 1.5, ease: motion.ease },
          )
          void leave.finished.then(() => {
            if (!owned.delete(ghost)) return
            runtime.release(ghost)
            ghost.remove()
          })
          if (label) {
            owned.add(label)
            runtime.set(label, { opacity: 0, y: motion.enterOffset })
            const geometry = runtime.observeGeometry(label)
            const arrive = runtime.animate(
              label,
              { opacity: 1, y: 0 },
              {
                type: 'spring',
                duration: motion.enterDuration * 2.2,
                bounce: motion.releaseBounce * 0.6,
              },
            )
            // Released on arrival: the same element carries the next label text.
            void arrive.finished.then(() => {
              geometry.dispose()
              if (!owned.delete(label)) return
              runtime.release(label)
            })
          }
        }
        const width = parseFloat(view.getComputedStyle(host).width)
        const { style } = host
        if (
          Math.abs(width - from.width) < 0.5 ||
          resizing ||
          style.width ||
          style.overflow ||
          style.whiteSpace
        )
          return
        // The new label stays on one line and is revealed by the growing edge.
        sized = true
        style.width = `${from.width}px`
        style.overflow = 'clip'
        style.whiteSpace = 'nowrap'
        const generation = ++resizeGeneration
        const settle = () => {
          if (generation === resizeGeneration) release(host)
        }
        void import('../button-size.js')
          .then(({ animateSize }) => {
            if (generation !== resizeGeneration || stage?.host !== host || !host.isConnected) {
              settle()
              return
            }
            resizing = animateSize(
              runtime,
              host,
              { width: 'auto' },
              componentMotion(theme.value, 'layout'),
            )
            return resizing.finished
          })
          .then(settle, settle)
      }
      function release(host: HTMLElement) {
        resizeGeneration++
        resizing = undefined
        if (!sized) return
        sized = false
        for (const name of ['width', 'overflow', 'white-space']) host.style.removeProperty(name)
      }
      watch(
        () => (props.loading ? props.loadingText : false),
        () => {
          before = stage ? measure(stage.host) : undefined
          // Retarget from the visible width, even if the previous import is still pending.
          if (sized && stage) {
            resizing?.stop({ restore: true })
            release(stage.host)
          }
        },
        { flush: 'pre' },
      )
      onUpdated(() => {
        const from = before
        before = undefined
        if (!from) return
        try {
          handOver(from)
        } catch {
          // Decoration only: a surface Jolt cannot claim keeps the plain swap.
          if (stage) release(stage.host)
        }
      })
      return () => {
        const { colors, control } = theme.value
        const tokens = theme.value.components.button
        const family = fontFamily(
          tokens.fontFamily ?? theme.value.typography.body.fontFamily,
          'web',
        )
        const size = control[props.size]
        const primary = props.variant === 'primary'
        const text = props.loading
          ? props.loadingText
          : (props.text ?? textContent(slots.default?.()))
        const leading = buttonContent(slots.leading?.())
        const trailing = buttonContent(slots.trailing?.())
        const composed = Boolean(slots.leading || slots.trailing)
        const indicator = props.loading && props.loadingIndicator !== 'none'
        const hasIcon = Boolean(composed || props.icon || props.trailingIcon || indicator)
        checkIconOnly(text, hasIcon, props.accessibilityLabel)
        const iconSize = iconSizes[props.size]
        const paddingX = hasIcon && !text ? Math.round((size.height - iconSize) / 2) : size.padding
        if (props.loading) labelled = true
        const label = () =>
          h(
            'span',
            {
              class: 'm-button-label',
              style: { minWidth: 0, maxWidth: '100%', overflowWrap: 'break-word' },
            },
            text,
          )
        const span = (name: typeof props.icon) => {
          if (!name || !renderIcon) return null
          const icon = renderIcon(name, iconSize)
          return h(
            'span',
            {
              class: 'm-icon',
              'aria-hidden': 'true',
              'data-m-icon': name,
              style: {
                fontFamily: icon.fontFamily,
                fontSize: `${iconSize}px`,
                width: `${iconSize}px`,
                height: `${iconSize}px`,
                lineHeight: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              },
            },
            icon.content,
          )
        }
        return h(
          props.href === undefined ? 'button' : 'a',
          mergeProps(
            lifecycle,
            {
              class: 'm-button',
              style: {
                boxSizing: 'border-box',
                display: 'inline-flex',
                flexWrap: composed ? 'wrap' : undefined,
                alignItems: 'center',
                justifyContent: 'center',
                gap: hasIcon ? '8px' : undefined,
                minHeight: `${size.height}px`,
                padding: `var(--m-button-padding-y, ${tokens.paddingY}px) var(--m-button-padding-x, ${paddingX}px)`,
                fontSize: `var(--m-button-font-size, ${size.fontSize}px)`,
                fontWeight: `var(--m-button-font-weight, ${tokens.fontWeight})`,
                fontFamily: `var(--m-button-font-family, ${family})`,
                lineHeight: `var(--m-button-line-height, ${tokens.lineHeight})`,
                backgroundColor: primary
                  ? colors.primary
                  : props.variant === 'secondary'
                    ? colors.elevated
                    : 'transparent',
                color: primary ? colors.onPrimary : colors.text,
                borderRadius: `var(--m-button-radius, ${resolveRadius(theme.value, tokens.radius)}px)`,
                boxShadow: `var(--m-button-shadow, ${shadowStyle(theme.value.elevation[tokens.elevation])})`,
                border: 0,
                margin: 0,
                textDecoration: 'none',
                filter: props.disabled ? 'opacity(0.45)' : undefined,
                flexGrow: nonNegative(props.grow, 'grow'),
                flexShrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
                minWidth: '44px',
                '--m-focus': colors.primary,
                '--m-light-color': primary ? colors.onPrimary : colors.primary,
                '--m-light-strength': primary ? 0.2 : 0.14,
              },
            },
            webAttrs({ ...attrs, ...viewAttrs(props) }),
            {
              type: props.href === undefined ? props.type : undefined,
              name: props.name,
              value: props.value,
              form: props.form,
              disabled: props.href === undefined ? props.disabled : undefined,
              'aria-disabled': props.disabled || props.loading || undefined,
              'aria-busy': props.loading || undefined,
              onClick: (event: MouseEvent) => {
                if (props.disabled || props.loading) {
                  event.preventDefault()
                  return
                }
                if (props.href === undefined && !event.defaultPrevented) emit('click')
              },
            },
            props.href === undefined
              ? {}
              : navigationAttrs(
                  navigation(),
                  props.disabled || props.loading,
                  () => emit('click'),
                  (error) => emit('error', error),
                ),
          ),
          hasIcon
            ? [
                ...(indicator
                  ? [
                      h(LoadingDecoration, {
                        kind: props.loadingIndicator as 'dots' | 'bars' | 'ring',
                        width: iconSize,
                        height: iconSize,
                        size: iconSize,
                        color: primary ? colors.onPrimary : colors.text,
                        radius: 'none',
                      }),
                    ]
                  : []),
                slots.leading
                  ? h('span', { class: 'm-button-adornment', 'aria-hidden': 'true', inert: '' }, [
                      h(ButtonAdornment, {}, { default: () => leading }),
                    ])
                  : span(props.icon),
                text ? label() : null,
                slots.trailing
                  ? h('span', { class: 'm-button-adornment', 'aria-hidden': 'true', inert: '' }, [
                      h(ButtonAdornment, {}, { default: () => trailing }),
                    ])
                  : span(props.trailingIcon),
              ]
            : labelled && text
              ? [label()]
              : text,
        )
      }
    },
  })
}
