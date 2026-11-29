import { useMotionSurface } from '../use-motion-surface.js'
import { useComponentPaint, useElementMoment } from '../component-motion.js'
import { useComponentContent } from '@getcortexlabs/mavis-core/vue'
import {
  defineComponent,
  getCurrentInstance,
  nextTick,
  h,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useId,
  watch,
} from 'vue'
import {
  useButtonAction,
  inputProps,
  inputEmits,
  useMavisTheme,
  useLayoutShrink,
  inputDecorationKey,
} from '@getcortexlabs/mavis-core/vue'
import {
  fontFamily,
  resolveRadius,
  nonNegative,
  resolveDimension,
  validateInput,
  iconSizes,
  inputActionSize,
  floatingLabelPose,
  floatingLabelOffset,
  focusRingPose,
  type FloatingLabelPose,
  type InputActionHandle,
} from '@getcortexlabs/mavis-core'
import { length, webAttrs } from '../style.js'
import { MIcon } from './MIcon.js'
import { MButton } from './MButton.js'
import { inputAttrs, describedBy, type InputEditorAttributes } from '../input-attrs.js'
import { useHydrationEdit } from '../hydration.js'

const Input = defineComponent({
  name: 'MInput',
  inheritAttrs: false,
  props: inputProps,
  emits: inputEmits,
  setup(props, { attrs, emit, expose }) {
    useButtonAction()
    const instance = getCurrentInstance()!
    const { theme } = useMavisTheme()
    const helper = useComponentContent(() => props.error || props.helperText, false)
    const helperMotion = useMotionSurface(() => helper)
    const decoration = inject(inputDecorationKey, undefined)
    const shrink = useLayoutShrink()
    const generatedId = `m-input-${useId()}`
    const editor = ref<HTMLInputElement | HTMLTextAreaElement>()
    const actionButton = ref<{ $el?: HTMLElement }>()
    const focused = ref(false)
    const field = ref<HTMLElement>()
    const ring = ref<HTMLElement>()
    const floating = ref<HTMLElement>()
    const fieldHeight = ref<number>()
    const rtl = ref(false)
    useComponentPaint(ring, () => focusRingPose(focused.value))
    // A field that is being typed in never moves; its message and ring still report the error.
    useElementMoment(
      field,
      () => props.error,
      (error, previous) =>
        error && !previous && !field.value?.contains(document.activeElement) ? 'shake' : false,
    )
    function labelPose(): FloatingLabelPose {
      const tokens = theme.value.components.input
      const value = hydrationEdit() ?? props.modelValue
      const trailing = props.trailingAction
        ? Math.max(inputActionSize + 12, tokens.paddingX) - tokens.paddingX
        : props.trailingIcon
          ? iconSizes.md + 10
          : 0
      return floatingLabelPose({
        raised: focused.value || value !== '',
        fieldHeight:
          fieldHeight.value ??
          Math.max(theme.value.control.md.height, props.trailingAction ? inputActionSize + 8 : 0),
        fontSize: tokens.fontSize ?? theme.value.typography.body.fontSize,
        raisedFontSize: theme.value.typography.caption.fontSize,
        lineHeight: tokens.lineHeight,
        inset: rtl.value ? trailing : props.icon ? iconSizes.md + 10 : 0,
        multiline: props.multiline,
        paddingY: tokens.paddingY,
        border: 1,
      })
    }
    // The label is laid out where it first renders, so server HTML is right before scripts run;
    // Jolt only carries it from there.
    let anchor: FloatingLabelPose | undefined
    const labelAnchor = () => (anchor ??= labelPose())
    useComponentPaint(floating, () => floatingLabelOffset(labelAnchor(), labelPose(), rtl.value))
    const hydrationEdit = useHydrationEdit(
      (root) => {
        const field = root.querySelector<HTMLInputElement | HTMLTextAreaElement>('.m-input-editor')
        if (
          field &&
          !props.disabled &&
          !props.readonly &&
          field.defaultValue === props.modelValue &&
          field.value !== field.defaultValue
        ) {
          // Adopt the user's edit as the hydration snapshot, including its HTML
          // value. The same node/caret survive; controlled reset still belongs to the app.
          field.defaultValue = field.value
          return field.value
        }
      },
      (value) => emit('update:modelValue', value),
    )
    watch(
      () => props.type,
      () => {
        const field = editor.value
        if (!field || document.activeElement !== field || field.selectionStart === null) return
        const start = field.selectionStart,
          end = field.selectionEnd!,
          direction = field.selectionDirection
        void nextTick(() => {
          if (
            editor.value !== field ||
            document.activeElement !== field ||
            field.selectionStart === null
          )
            return
          field.setSelectionRange(start, end, direction ?? undefined)
        })
      },
      { flush: 'pre' },
    )
    let observer: ResizeObserver | undefined
    let observed: HTMLElement | undefined
    let width = 0
    let frame: number | undefined
    let measured = ''

    function resize() {
      const field = editor.value
      if (!field || field.tagName !== 'TEXTAREA') return
      const key = JSON.stringify([
        field.value,
        field.clientWidth,
        props.rows,
        theme.value.typography.body.fontSize,
        theme.value.components.input,
      ])
      // Resetting height can move Safari's scroll position while a pointer is
      // down. Focus/blur renders do not need to measure unchanged content.
      if (key === measured) return
      measured = key
      field.style.height = 'auto'
      field.style.height = `${field.scrollHeight + 2}px`
    }
    function measureField() {
      if (!props.floatingLabel || !editor.value) return
      const height = editor.value.offsetHeight
      if (height && height !== fieldHeight.value) fieldHeight.value = height
      const direction = getComputedStyle(editor.value).direction === 'rtl'
      if (direction !== rtl.value) rtl.value = direction
    }
    function observe() {
      // HTML reset must not replace a controlled value behind the application's back.
      // Applications reset their models in @reset.prevent; ordinary reset keeps them intact.
      if (editor.value) editor.value.defaultValue = props.modelValue
      if (editor.value !== observed) {
        observer?.disconnect()
        observed = editor.value
        measured = ''
        width = 0
        if (observed && props.multiline) observer?.observe(observed)
      }
      resize()
      measureField()
    }
    onMounted(() => {
      if (typeof document !== 'undefined') focused.value = editor.value === document.activeElement
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(([entry]) => {
          if (!entry || entry.contentRect.width === width) return
          width = entry.contentRect.width
          // The new height also resizes observed ancestors, such as a grid. Inside this
          // delivery browsers report that as a ResizeObserver loop error.
          if (frame !== undefined) cancelAnimationFrame(frame)
          frame = requestAnimationFrame(() => {
            frame = undefined
            resize()
          })
        })
      }
      observe()
    })
    onUpdated(observe)
    onBeforeUnmount(() => {
      observer?.disconnect()
      if (frame !== undefined) cancelAnimationFrame(frame)
    })
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled) editor.value?.blur()
      },
    )
    expose({
      focusAction: () => {
        if (props.disabled || props.readonly || props.trailingAction?.disabled) return
        actionButton.value?.$el?.focus?.({ preventScroll: true })
      },
      focus: () => {
        if (!props.disabled) editor.value?.focus()
      },
      blur: () => editor.value?.blur(),
    } satisfies InputActionHandle)

    return () => {
      validateInput(props)
      const { colors, radius, typography, control, space } = theme.value
      const id = props.id ?? generatedId
      const message = props.error || props.helperText
      const forwarded = inputAttrs(attrs)
      const text = props.type === 'text' || props.type === 'search'
      const border = props.error ? colors.danger : focused.value ? colors.primary : colors.border
      const tokens = theme.value.components.input
      const fontSize = tokens.fontSize ?? typography.body.fontSize
      const family = fontFamily(tokens.fontFamily ?? typography.body.fontFamily, 'web')
      const action = props.trailingAction
      const float = props.floatingLabel
      const raised = focused.value || (hydrationEdit() ?? props.modelValue) !== ''
      const at = float ? labelAnchor() : undefined
      const background = props.readonly ? colors.elevated : colors.surface
      const label = h(
        'label',
        float
          ? {
              ref: floating,
              for: id,
              class: 'm-input-float',
              'data-raised': raised ? '' : undefined,
              style: {
                position: 'absolute',
                top: `${at!.center - (at!.fontSize * tokens.lineHeight) / 2}px`,
                insetInlineStart: `calc(var(--m-input-padding-x, ${tokens.paddingX}px) - 4px + ${at!.inset}px)`,
                maxWidth: `calc(100% - 2 * var(--m-input-padding-x, ${tokens.paddingX}px))`,
                boxSizing: 'border-box',
                padding: '0 4px',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
                pointerEvents: 'none',
                color: props.error ? colors.danger : focused.value ? colors.primary : colors.muted,
                // Only the half below the border needs the field's color to cut through it.
                background: `linear-gradient(transparent calc(50% - 1px), ${background} calc(50% - 1px))`,
                fontFamily: `var(--m-input-font-family, ${family})`,
                fontSize: `${at!.fontSize}px`,
                fontWeight: raised ? '600' : tokens.fontWeight,
                lineHeight: tokens.lineHeight,
              },
            }
          : {
              for: id,
              style: {
                color: colors.text,
                fontSize: `${typography.caption.fontSize}px`,
                fontWeight: '600',
                lineHeight: 1.4,
              },
            },
        props.label,
      )
      const icon = (name: typeof props.icon, trailing: boolean) => {
        if (!name) return null
        // A lent surface owns the icon's transform, so the icon is centred by its offset instead.
        const lent = trailing ? undefined : decoration?.icon
        return h(MIcon, {
          name,
          size: 'md',
          tone: props.error ? 'danger' : 'muted',
          motionSurface: lent,
          style: {
            position: 'absolute',
            [trailing ? 'right' : 'left']: `var(--m-input-padding-x, ${tokens.paddingX}px)`,
            top: props.multiline
              ? `var(--m-input-padding-y, ${tokens.paddingY}px)`
              : lent
                ? `calc(50% - ${iconSizes.md / 2}px)`
                : '50%',
            transform: props.multiline || lent ? undefined : 'translateY(-50%)',
            pointerEvents: 'none',
          },
        })
      }
      return h(
        'div',
        mergeProps(
          {
            class: 'm-input',
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: `${space.sm}px`,
              minWidth: 0,
              fontFamily: fontFamily(typography.body.fontFamily, 'web'),
              flexGrow: nonNegative(props.grow, 'grow'),
              flexShrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
              width: length(resolveDimension(props.width)),
              opacity: props.disabled ? 0.5 : 1,
              paddingTop: float
                ? `${Math.ceil((typography.caption.fontSize * 1.4) / 2)}px`
                : undefined,
              '--m-input-placeholder': colors.muted,
            },
          },
          webAttrs({ ...forwarded.wrapper, accessibilityHidden: props.accessibilityHidden }),
        ),
        [
          float ? null : label,
          h(
            'div',
            {
              ref: field,
              class: 'm-input-field',
              style: { position: 'relative', display: 'flex' },
            },
            [
              h(
                props.multiline ? 'textarea' : 'input',
                mergeProps(forwarded.editor, {
                  ref: editor,
                  id,
                  class: 'm-input-editor',
                  type: props.multiline ? undefined : props.type,
                  rows: props.multiline ? props.rows : undefined,
                  value: hydrationEdit() ?? props.modelValue,
                  name: props.name,
                  autocomplete: props.autocomplete,
                  required: props.required,
                  inputmode: props.inputmode,
                  form: props.form,
                  placeholder: float && !raised ? undefined : props.placeholder,
                  disabled: props.disabled,
                  readonly: props.readonly,
                  maxlength: props.maxLength,
                  autocapitalize: props.autocapitalize ?? (text ? 'sentences' : 'none'),
                  autocorrect: (props.autocorrect ?? text) ? 'on' : 'off',
                  spellcheck: props.autocorrect ?? text,
                  enterkeyhint: props.multiline ? 'enter' : props.returnKey,
                  'aria-invalid': props.error ? 'true' : forwarded.editor['aria-invalid'],
                  'aria-describedby': describedBy(
                    forwarded.editor['aria-describedby'],
                    message ? `${id}-message` : undefined,
                  ),
                  style: {
                    boxSizing: 'border-box',
                    width: '100%',
                    minWidth: 0,
                    minHeight: `${props.multiline ? props.rows * fontSize * tokens.lineHeight + tokens.paddingY * 2 + 2 : Math.max(control.md.height, action ? inputActionSize + 8 : 0)}px`,
                    margin: 0,
                    paddingTop: `var(--m-input-padding-y, ${tokens.paddingY}px)`,
                    paddingBottom: `var(--m-input-padding-y, ${tokens.paddingY}px)`,
                    paddingLeft: props.icon
                      ? `calc(var(--m-input-padding-x, ${tokens.paddingX}px) + ${iconSizes.md + 10}px)`
                      : `var(--m-input-padding-x, ${tokens.paddingX}px)`,
                    paddingRight: action
                      ? `max(var(--m-input-padding-x, ${tokens.paddingX}px), ${inputActionSize + 12}px)`
                      : props.trailingIcon
                        ? `calc(var(--m-input-padding-x, ${tokens.paddingX}px) + ${iconSizes.md + 10}px)`
                        : `var(--m-input-padding-x, ${tokens.paddingX}px)`,
                    border: `1px solid ${border}`,
                    borderRadius: `var(--m-input-radius, ${resolveRadius(theme.value, tokens.radius)}px)`,
                    outline: 'none',
                    fontFamily: `var(--m-input-font-family, ${family})`,
                    fontSize: `var(--m-input-font-size, ${fontSize}px)`,
                    fontWeight: `var(--m-input-font-weight, ${tokens.fontWeight})`,
                    lineHeight: `var(--m-input-line-height, ${tokens.lineHeight})`,
                    backgroundColor: background,
                    color: colors.text,
                    caretColor: colors.primary,
                    resize: 'none',
                    overflow: props.multiline ? 'hidden' : undefined,
                  },
                  onInput: (event: Event) => {
                    if (props.disabled || props.readonly) return
                    const value = (event.target as HTMLInputElement).value
                    if (value !== props.modelValue) emit('update:modelValue', value)
                    resize()
                  },
                  onFocus: () => {
                    focused.value = true
                    emit('focus')
                  },
                  onBlur: () => {
                    focused.value = false
                    emit('blur')
                  },
                  onKeydown: (event: KeyboardEvent) => {
                    if (
                      event.key !== 'Enter' ||
                      event.defaultPrevented ||
                      event.isComposing ||
                      event.keyCode === 229 ||
                      props.multiline
                    )
                      return
                    // An existing component handler owns this action (for example, focus next).
                    // Without one, leave implicit submission and validation to the HTML form.
                    const listeners = instance.vnode.props
                    if (!listeners?.onSubmit && !listeners?.onSubmitOnce && editor.value?.form)
                      return
                    event.preventDefault()
                    if (!props.disabled && !props.readonly)
                      emit('submit', (event.target as HTMLInputElement).value)
                  },
                }),
              ),
              h('span', {
                ref: ring,
                class: 'm-input-ring',
                'aria-hidden': 'true',
                style: {
                  borderColor: border,
                  borderRadius: `calc(var(--m-input-radius, ${resolveRadius(theme.value, tokens.radius)}px) + 2px)`,
                },
              }),
              float ? label : null,
              icon(props.icon, false),
              icon(props.trailingIcon, true),
              action
                ? h(MButton, {
                    ref: actionButton,
                    class: 'm-input-action',
                    type: 'button',
                    icon: action.icon,
                    accessibilityLabel: action.label,
                    variant: 'ghost',
                    motionSurface: decoration?.action,
                    disabled: props.disabled || props.readonly || action.disabled,
                    style: {
                      position: 'absolute',
                      right: '4px',
                      // Positioning must not overwrite the Button's Jolt-owned transform on updates.
                      top: props.multiline ? '4px' : `calc(50% - ${inputActionSize / 2}px)`,
                      height: `${inputActionSize}px`,
                      width: `${inputActionSize}px`,
                      minHeight: `${inputActionSize}px`,
                      padding: 0,
                    },
                    onPointerdown: (event: PointerEvent) => {
                      if (event.button === 0 && document.activeElement === editor.value)
                        event.preventDefault()
                    },
                    onClick: () => {
                      if (!props.disabled && !props.readonly && !action.disabled) emit('action')
                    },
                  })
                : null,
            ],
          ),
          message
            ? h(
                'p',
                {
                  ...helperMotion,
                  id: `${id}-message`,
                  style: {
                    margin: 0,
                    fontSize: `${typography.caption.fontSize}px`,
                    lineHeight: 1.4,
                    color: props.error ? colors.danger : colors.muted,
                  },
                },
                message,
              )
            : null,
        ],
      )
    }
  },
})

// Vue's options overload does not infer setupContext.expose() in its constructor type.
export const MInput = Input as typeof Input & {
  new (): InstanceType<typeof Input> & InputActionHandle & { $props: InputEditorAttributes }
}
