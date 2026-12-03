import { defineComponent, h, provide, ref } from 'vue'
import {
  checkIconOnly,
  iconSizes,
  nonNegative,
  resolveRadius,
  resolveSpace,
} from '@getcortexlabs/mavis-core'
import {
  ButtonAdornment,
  actionEmits,
  buttonContent,
  buttonProps,
  cardProps,
  layoutDirection,
  linkEmits,
  linkProps,
  textContent,
  useButtonAction,
  useLayoutShrink,
  useMavisTheme,
  useNavigationOptions,
} from '@getcortexlabs/mavis-core/vue'
import { boxProps, familyOf, hostAttrs, shadowValue, typography } from '../style.js'
import { useMotionSurface, usePressScale } from '../motion.js'
import { useDesktopHost, useNode } from '../context.js'
import { checkRefused } from '../contract.js'
import { navigate } from '../navigation.js'
import { MIcon } from './text.js'

export const MButton = defineComponent({
  name: 'MButton',
  inheritAttrs: false,
  props: buttonProps,
  emits: actionEmits,
  setup(props, { attrs, slots, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const navigation = useNavigationOptions(props)
    const host = useDesktopHost()
    const node = useNode()
    const pressed = ref(false)
    useMotionSurface(() => props.motionSurface, node)
    const press = usePressScale(
      node,
      () => theme.value,
      () => Boolean(props.motionSurface),
    )
    async function activate() {
      if (props.disabled || props.loading) return
      emit('click')
      try {
        await navigate(host, navigation())
      } catch (error) {
        emit('error', error)
      }
    }
    return () => {
      checkRefused('MButton', props)
      const { shortcut, ...rest } = attrs
      const { colors } = theme.value
      const size = theme.value.control[props.size]
      const tokens = theme.value.components.button
      const text = props.loading
        ? props.loadingText
        : (props.text ?? textContent(slots.default?.()))
      const hasIcon = Boolean(props.icon || props.trailingIcon || slots.leading || slots.trailing)
      checkIconOnly(text, hasIcon, props.accessibilityLabel)
      const primary = props.variant === 'primary'
      const tone = primary ? 'onPrimary' : 'text'
      const iconSize = iconSizes[props.size]
      const adornment = (slot: typeof slots.leading, name: typeof props.icon) =>
        slot
          ? h(ButtonAdornment, null, { default: () => buttonContent(slot()) })
          : name
            ? h(MIcon, { name, size: iconSize, tone })
            : null
      return h(
        'press',
        {
          ref: node,
          direction: 'row',
          justify: 'center',
          align: 'center',
          gap: 8,
          minHeight: size.height,
          minWidth: size.height,
          paddingX: hasIcon && !text ? Math.round((size.height - iconSize) / 2) : size.padding,
          paddingY: tokens.paddingY,
          backgroundColor: primary
            ? colors.primary
            : props.variant === 'secondary'
              ? colors.elevated
              : undefined,
          radius: resolveRadius(theme.value, tokens.radius),
          shadow:
            props.variant === 'ghost'
              ? undefined
              : shadowValue(theme.value.elevation[tokens.elevation]),
          opacity: props.disabled ? 0.45 : pressed.value && props.motionSurface ? 0.82 : 1,
          focusColor: colors.primary,
          grow: nonNegative(props.grow, 'grow'),
          shrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
          disabled: props.disabled || props.loading || undefined,
          busy: props.loading || undefined,
          shortcut,
          role: props.href === undefined ? 'button' : 'link',
          ...hostAttrs('MButton', props, rest),
          label: props.accessibilityLabel ?? text,
          onPress: activate,
          onPressChange: (value: boolean) => {
            pressed.value = value
            press(value)
          },
        },
        [
          props.loading && props.loadingIndicator !== 'none'
            ? h('spinner', { size: iconSize, color: colors[tone], shrink: 0 })
            : adornment(slots.leading, props.icon),
          text
            ? h('text', {
                text,
                fontSize: size.fontSize,
                fontWeight: tokens.fontWeight,
                fontFamily: familyOf(theme.value, host.backend.target, tokens.fontFamily),
                lineHeight: tokens.lineHeight,
                color: colors[tone],
                textAlign: 'center',
                shrink: 1,
                accessibilityHidden: true,
              })
            : null,
          adornment(slots.trailing, props.trailingIcon),
        ],
      )
    }
  },
})

export const MLink = defineComponent({
  name: 'MLink',
  inheritAttrs: false,
  props: linkProps,
  emits: linkEmits,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const navigation = useNavigationOptions(props)
    const host = useDesktopHost()
    async function activate() {
      if (props.disabled) return
      emit('click')
      try {
        await navigate(host, navigation())
      } catch (error) {
        emit('error', error)
      }
    }
    return () => {
      const text = props.text ?? textContent(slots.default?.())
      if (!(props.accessibilityLabel ?? text).trim()) throw new TypeError('MLink requires a name.')
      return h(
        'press',
        {
          direction: 'row',
          justify: 'center',
          align: 'center',
          minHeight: props.inline ? undefined : 44,
          opacity: props.disabled ? 0.45 : 1,
          focusColor: theme.value.colors.primary,
          grow: nonNegative(props.grow, 'grow'),
          shrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
          disabled: props.disabled || undefined,
          role: 'link',
          ...hostAttrs('MLink', props, attrs),
          label: props.accessibilityLabel ?? text,
          onPress: activate,
        },
        [
          h('text', {
            text,
            ...typography(theme.value, host.backend.target, 'body'),
            color: theme.value.colors.primary,
            underline: true,
            shrink: 1,
            accessibilityHidden: true,
          }),
        ],
      )
    }
  },
})

export const MCard = defineComponent({
  name: 'MCard',
  inheritAttrs: false,
  props: cardProps,
  emits: actionEmits,
  setup(props, { attrs, slots, emit }) {
    const acts = () => props.interactive || props.href !== undefined
    useButtonAction(acts)
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const navigation = useNavigationOptions(props)
    const host = useDesktopHost()
    const node = useNode()
    const pressed = ref(false)
    useMotionSurface(() => props.motionSurface, node)
    const press = usePressScale(
      node,
      () => theme.value,
      () => Boolean(props.motionSurface),
    )
    provide(layoutDirection, 'column')
    async function activate() {
      if (!acts() || props.disabled) return
      emit('click')
      try {
        await navigate(host, navigation())
      } catch (error) {
        emit('error', error)
      }
    }
    return () => {
      const { colors } = theme.value
      const tokens = theme.value.components.card
      const sized = props.padding !== undefined || props.paddingX !== undefined
      const tall = props.padding !== undefined || props.paddingY !== undefined
      const fallback = resolveSpace(theme.value, tokens.padding)
      const box = boxProps(theme.value, props, shrink.value)
      const own = hostAttrs('MCard', props, attrs)
      return h(
        acts() ? 'press' : 'view',
        {
          ref: node,
          ...box,
          paddingX: sized ? box.paddingX : fallback,
          paddingY: tall ? box.paddingY : fallback,
          radius: box.radius ?? resolveRadius(theme.value, tokens.radius),
          backgroundColor: props.backgroundColor ?? colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          shadow: shadowValue(theme.value.elevation[props.elevation ?? tokens.elevation]),
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, props.gap ?? 'none'),
          opacity: acts() && props.disabled ? 0.45 : pressed.value && props.motionSurface ? 0.9 : 1,
          ...own,
          ...(acts()
            ? {
                focusColor: colors.primary,
                disabled: props.disabled || undefined,
                role: props.href === undefined ? 'button' : 'link',
                onPress: activate,
                onPressChange: (value: boolean) => {
                  pressed.value = value
                  press(value)
                },
              }
            : // A labelled card with no action is read as one element, as on the other renderers.
              { role: own.role ?? (props.accessibilityLabel ? 'img' : undefined) }),
        },
        slots.default?.(),
      )
    }
  },
})
