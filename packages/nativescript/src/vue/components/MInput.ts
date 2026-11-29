import { useComponentContent, useComponentState } from '@getcortexlabs/mavis-core/vue'
import {
  defineComponent,
  h,
  mergeProps,
  ref,
  shallowRef,
  registerElement,
  watch,
  provide,
  inject,
  onBeforeUnmount,
} from 'nativescript-vue'
import {
  useButtonAction,
  inputProps,
  inputEmits,
  useMavisTheme,
  useLayoutShrink,
  layoutDirection,
  inputDecorationKey,
} from '@getcortexlabs/mavis-core/vue'
import {
  validateInput,
  fontFamily,
  resolveRadius,
  nonNegative,
  resolveDimension,
  iconSizes,
  inputActionSize,
  floatingLabelPose,
  floatingLabelOffset,
  focusRingPose,
  type InputActionHandle,
} from '@getcortexlabs/mavis-core'
import { isAndroid } from '@nativescript/core'
import type { EventData, PropertyChangeData, TextField, TextView, View } from '@nativescript/core'
import { MavisTextField } from '../../native/text-field'
import { MavisTextView } from '../../native/text-view'
import { MText } from './MText.js'
import { MIcon } from './MIcon.js'
import { MButton } from './MButton.js'
import { MBox } from './layout.js'
import { useViewMoment } from '../use-moment.js'
import { keepEditingOn } from '../../native/input-action'
import { useNativeViewAttrs } from '../accessibility.js'
import { notifyAccessibilityLayout } from '../../native/accessibility-layout'

registerElement('MavisTextField', () => MavisTextField)
registerElement('MavisTextView', () => MavisTextView)

const Input = defineComponent({
  name: 'MInput',
  inheritAttrs: false,
  props: inputProps,
  emits: inputEmits,
  setup(props, { attrs, emit, expose }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const helper = useComponentContent(() => props.error || props.helperText, false)
    const shrink = useLayoutShrink()
    provide(layoutDirection, 'column')
    const nativeAttrs = useNativeViewAttrs(props)
    const decoration = inject(inputDecorationKey, undefined)
    const editor = shallowRef<{ nativeView: TextField | TextView }>()
    const actionButton = shallowRef<{ $el?: { nativeView?: View } }>()
    const focused = ref(false)
    const editorHeight = ref<number>()
    const labelHeight = ref<number>()
    const ring = useComponentState(() => focusRingPose(focused.value))
    function labelGeometry(raised: boolean) {
      const tokens = theme.value.components.input
      const fontSize = tokens.fontSize ?? theme.value.typography.body.fontSize
      return {
        raised,
        fieldHeight:
          editorHeight.value ??
          Math.max(theme.value.control.md.height, props.trailingAction ? inputActionSize + 8 : 0),
        fontSize,
        raisedFontSize: theme.value.typography.caption.fontSize,
        lineHeight: (labelHeight.value ?? fontSize * tokens.lineHeight) / fontSize,
        inset: props.icon ? iconSizes.md + 10 : 0,
        multiline: props.multiline,
        paddingY: tokens.paddingY,
        border: 2,
      }
    }
    // The label is laid out at rest; Jolt carries it into the border and back.
    const floating = useComponentState(() =>
      floatingLabelOffset(
        floatingLabelPose(labelGeometry(false)),
        floatingLabelPose(labelGeometry(focused.value || props.modelValue !== '')),
      ),
    )
    // A field that is being typed in never moves; its message and border still report the error.
    const shake = useViewMoment(
      () => props.error,
      theme,
      (error, previous) => (error && !previous && !focused.value ? 'shake' : false),
    )
    let focusFeedback: ReturnType<typeof setTimeout> | undefined
    function cancelFocusFeedback() {
      clearTimeout(focusFeedback)
      focusFeedback = undefined
    }
    let releaseAction: (() => void) | undefined
    function clearAction() {
      releaseAction?.()
      releaseAction = undefined
    }
    onBeforeUnmount(() => {
      cancelFocusFeedback()
      clearAction()
    })
    function blur() {
      const view = editor.value?.nativeView
      view?.dismissSoftInput()
      view?.android?.clearFocus()
    }
    watch(
      () => props.disabled || props.readonly,
      (blocked) => {
        if (blocked) blur()
      },
    )
    expose({
      focusAction: () => {
        if (props.disabled || props.readonly || props.trailingAction?.disabled) return
        const view = actionButton.value?.$el?.nativeView
        if (!view?.isLoaded) return
        view.focus()
        if (isAndroid) view.android?.performAccessibilityAction(64, null)
        else notifyAccessibilityLayout(view)
      },
      focus: () => {
        if (!props.disabled && !props.readonly) editor.value?.nativeView.focus()
      },
      blur,
    } satisfies InputActionHandle)

    return () => {
      validateInput(props)
      const { colors, radius, typography, control, space } = theme.value
      const message = props.error || props.helperText
      const text = props.type === 'text' || props.type === 'search'
      const capitalize = props.autocapitalize ?? (text ? 'sentences' : 'none')
      const border = props.error ? colors.danger : focused.value ? colors.primary : colors.border
      const tokens = theme.value.components.input
      const fontSize = tokens.fontSize ?? typography.body.fontSize
      const family = fontFamily(
        tokens.fontFamily ?? typography.body.fontFamily,
        isAndroid ? 'android' : 'ios',
      )
      const inset = tokens.paddingX + iconSizes.md + 10
      const action = props.trailingAction
      const float = props.floatingLabel
      const raised = focused.value || props.modelValue !== ''
      // Icons sit over the editor box and let touches through to it.
      const icon = (name: typeof props.icon, trailing: boolean) =>
        name
          ? h(MIcon, {
              name,
              size: 'md',
              tone: props.error ? 'danger' : 'muted',
              motionSurface: trailing ? undefined : decoration?.icon,
              row: 1,
              isUserInteractionEnabled: false,
              style: {
                horizontalAlignment: trailing ? 'right' : 'left',
                verticalAlignment: props.multiline ? 'top' : 'middle',
                marginLeft: trailing ? 0 : tokens.paddingX,
                marginRight: trailing ? tokens.paddingX : 0,
                marginTop: space.sm + (props.multiline ? 14 : 0),
              },
            })
          : null
      return h(
        'GridLayout',
        mergeProps(
          {
            ...shake.handlers,
            rows: 'auto,auto,auto',
            accessibilityHidden: nativeAttrs().accessibilityHidden,
            style: {
              width: resolveDimension(props.width),
              flexGrow: nonNegative(props.grow, 'grow'),
              flexShrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
              minWidth: 0,
              opacity: props.disabled ? 0.5 : 1,
            },
          },
          attrs,
        ),
        [
          float
            ? null
            : h(MText, {
                text: props.label,
                variant: 'caption',
                accessibilityHidden: true,
                style: { fontWeight: '600' },
              }),
          h(props.multiline ? 'MavisTextView' : 'MavisTextField', {
            ...nativeAttrs(),
            row: 1,
            ref: editor,
            text: props.modelValue,
            hint: float && !raised ? '' : props.placeholder,
            editable: !props.disabled && !props.readonly,
            isEnabled: !props.disabled,
            isUserInteractionEnabled: !props.disabled,
            ...(props.multiline
              ? {}
              : {
                  secure: props.type === 'password',
                  closeOnReturn: false,
                  returnKeyType: props.returnKey,
                }),
            keyboardType:
              props.inputmode === 'decimal'
                ? 'decimal'
                : props.inputmode === 'numeric'
                  ? 'number'
                  : props.type === 'tel'
                    ? 'phone'
                    : ['email', 'url'].includes(props.type)
                      ? props.type
                      : undefined,
            autocapitalizationType: capitalize === 'characters' ? 'allcharacters' : capitalize,
            autocorrect: props.autocorrect ?? text,
            maxLength: props.maxLength ?? Infinity,
            updateTextTrigger: 'textChanged',
            iosAccessibilityAdjustsFontSize: true,
            accessibilityLabel: props.label,
            accessibilityHint: message,
            style: {
              flexShrink: 0,
              minWidth: 0,
              minHeight: props.multiline
                ? props.rows * fontSize * tokens.lineHeight + tokens.paddingY * 2 + 2
                : Math.max(control.md.height, action ? inputActionSize + 8 : 0),
              padding: tokens.paddingY,
              paddingLeft: props.icon ? inset : tokens.paddingX,
              paddingRight: action
                ? Math.max(inputActionSize + 12, tokens.paddingX)
                : props.trailingIcon
                  ? inset
                  : tokens.paddingX,
              margin: 0,
              marginTop: space.sm,
              fontSize,
              fontFamily: family,
              fontWeight: tokens.fontWeight,
              lineHeight: fontSize * (tokens.lineHeight - 1),
              color: colors.text,
              placeholderColor: colors.muted,
              backgroundColor: props.readonly ? colors.elevated : colors.surface,
              borderColor: props.error ? colors.danger : colors.border,
              borderWidth: 2,
              borderRadius: resolveRadius(theme.value, tokens.radius),
            },
            onTextChange: (event: PropertyChangeData) => {
              const value = String(event.value ?? '')
              if (!props.disabled && !props.readonly && value !== props.modelValue)
                emit('update:modelValue', value)
            },
            onFocus: () => {
              cancelFocusFeedback()
              const view = editor.value?.nativeView
              if (view?.android) {
                // Repainting the border invalidates Android's text layout. Let EditText finish
                // its touch event and request the IME before updating the focus appearance.
                focusFeedback = setTimeout(() => {
                  focusFeedback = undefined
                  if (view.isLoaded && view.android?.hasFocus()) focused.value = true
                }, 0)
              } else focused.value = true
              emit('focus')
            },
            onBlur: () => {
              cancelFocusFeedback()
              focused.value = false
              emit('blur')
            },
            onUnloaded: () => {
              cancelFocusFeedback()
              focused.value = false
            },
            onLayoutChanged: (event: EventData) => {
              const height = (event.object as View).getActualSize().height
              if (height && height !== editorHeight.value) editorHeight.value = height
            },
            onReturnPress: (event: EventData) => {
              const field = event.object as TextField
              if (props.multiline || props.disabled || props.readonly || field.ios?.markedTextRange)
                return
              emit('submit', field.text ?? '')
            },
          }),
          // The focused border grows in over the editor's resting one.
          h(MBox, {
            row: 1,
            motionSurface: ring,
            isUserInteractionEnabled: false,
            accessibilityHidden: true,
            style: {
              marginTop: space.sm,
              borderColor: border,
              borderWidth: 2,
              borderRadius: resolveRadius(theme.value, tokens.radius),
            },
          }),
          float
            ? h(MText, {
                row: 1,
                text: props.label,
                motionSurface: floating,
                accessibilityHidden: true,
                isUserInteractionEnabled: false,
                originX: 0,
                originY: 0.5,
                wrap: false,
                onLayoutChanged: (event: EventData) => {
                  const height = (event.object as View).getActualSize().height
                  if (height && height !== labelHeight.value) labelHeight.value = height
                },
                style: {
                  horizontalAlignment: 'left',
                  verticalAlignment: props.multiline ? 'top' : 'middle',
                  marginTop: space.sm + (props.multiline ? 2 + tokens.paddingY : 0),
                  marginLeft: tokens.paddingX - 4 + (props.icon ? iconSizes.md + 10 : 0),
                  marginRight: tokens.paddingX,
                  paddingLeft: 4,
                  paddingRight: 4,
                  fontSize,
                  fontFamily: family,
                  fontWeight: raised ? '600' : tokens.fontWeight,
                  lineHeight: 0,
                  color: props.error
                    ? colors.danger
                    : focused.value
                      ? colors.primary
                      : colors.muted,
                  backgroundColor: props.readonly ? colors.elevated : colors.surface,
                },
              })
            : null,
          icon(props.icon, false),
          icon(props.trailingIcon, true),
          action
            ? h(MButton, {
                ref: actionButton,
                row: 1,
                icon: action.icon,
                accessibilityLabel: action.label,
                variant: 'ghost',
                motionSurface: decoration?.action,
                disabled: props.disabled || props.readonly || action.disabled,
                style: {
                  horizontalAlignment: 'right',
                  verticalAlignment: props.multiline ? 'top' : 'middle',
                  width: inputActionSize,
                  minHeight: inputActionSize,
                  padding: 0,
                  marginRight: 4,
                  marginTop: space.sm + (props.multiline ? 4 : 0),
                },
                onClick: () => {
                  if (!props.disabled && !props.readonly && !action.disabled) emit('action')
                },
                onLoaded: (event: EventData) => {
                  clearAction()
                  releaseAction = keepEditingOn(
                    event.object as View,
                    () => editor.value?.nativeView,
                  )
                },
                onUnloaded: clearAction,
              })
            : null,
          message
            ? h(MText, {
                row: 2,
                style: { marginTop: space.sm },
                text: message,
                motionSurface: helper,
                variant: 'caption',
                tone: props.error ? 'danger' : 'muted',
              })
            : null,
        ],
      )
    }
  },
})

// Keep the constructor declaration aligned with the portable handle exposed above.
export const MInput = Input as typeof Input & {
  new (): InstanceType<typeof Input> & InputActionHandle
}
