import { defineComponent, h, onScopeDispose, watch, type PropType } from 'vue'
import type { MotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { createWorkflows, formErrorsProps, formGroupProps } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { useMotionSurface } from '../motion.js'
import type { NativeNode } from '../node.js'
import { MButton } from './actions.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MIcon, MText } from './text.js'
import { FieldMessage } from './field.js'

/** A column that also plays a motion surface: the summary arrives with one. */
const SurfaceColumn = defineComponent({
  name: 'MavisSurfaceColumn',
  inheritAttrs: false,
  props: { motionSurface: Object as PropType<MotionSurface> },
  setup(props, { attrs, slots }) {
    const node = useNode()
    useMotionSurface(() => props.motionSurface, node)
    return () =>
      h(
        MColumn,
        {
          ...attrs,
          ref: (instance: unknown) => {
            node.value = (instance as { $el?: NativeNode } | null)?.$el
          },
        },
        slots,
      )
  },
})

const shared = createWorkflows(
  {
    Column: SurfaceColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Box: MBox,
    Icon: MIcon,
    FieldMessage,
  },
  'native',
)

/** A heading and a description over related fields, read as one named group. */
export const MFormGroup = defineComponent({
  name: 'MFormGroup',
  inheritAttrs: false,
  props: formGroupProps,
  setup(props, { attrs, slots }) {
    return () =>
      h(
        shared.MFormGroup,
        { ...props, role: 'group', accessibilityLabel: props.label, ...attrs },
        slots,
      )
  },
})

/**
 * The errors of a form, each one a button that takes the keyboard to the field it names. With
 * `announce`, the system reads a new summary aloud.
 */
export const MFormErrors = defineComponent({
  name: 'MFormErrors',
  inheritAttrs: false,
  props: formErrorsProps,
  setup(props, { attrs }) {
    const host = useDesktopHost()
    let said = ''
    const speak = () => {
      const { errors } = props.form.state
      const text = errors.length
        ? [
            props.title,
            ...errors.map((error) => {
              const label = props.form.label(error.field)
              return label ? `${label}: ${error.message}` : error.message
            }),
          ].join('. ')
        : ''
      if (props.announce && text && text !== said) host.backend.announce(text)
      said = text
    }
    let release: (() => void) | undefined
    watch(
      () => props.form,
      (form) => {
        release?.()
        release = form.subscribe(speak)
        speak()
      },
      { immediate: true },
    )
    onScopeDispose(() => release?.())
    return () =>
      h(shared.MFormErrors, {
        ...props,
        role: props.announce ? 'alert' : 'group',
        ...attrs,
      })
  },
})
