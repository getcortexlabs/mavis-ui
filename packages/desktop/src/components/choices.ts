import { defineComponent, h } from 'vue'
import {
  canChoose,
  choiceKey,
  segmentedFocusTarget,
  validateChoices,
  validateSegments,
  type ChoiceOption,
} from '@getcortexlabs/mavis-core'
import {
  checkboxEmits,
  checkboxProps,
  radioGroupEmits,
  radioGroupProps,
  segmentedEmits,
  segmentedProps,
  switchEmits,
  switchProps,
  useButtonAction,
  useComponentState,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent } from '../node.js'
import { hostAttrs, shadowValue, typography } from '../style.js'
import { captions, sizing, useRoving, useSlide } from './choice-parts.js'
import { MIcon } from './text.js'

const centred = { alignSelf: 'center', justifySelf: 'center' }

/** A box that is checked, mixed or empty, drawn with the colours of the theme. */
export const MCheckbox = defineComponent({
  name: 'MCheckbox',
  inheritAttrs: false,
  props: checkboxProps,
  emits: checkboxEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const { target } = useDesktopHost().backend
    const mark = useComponentState(() => ({
      opacity: props.modelValue || props.indeterminate ? 1 : 0,
    }))
    function toggle() {
      if (props.disabled) return
      const next = props.indeterminate || !props.modelValue
      if (props.indeterminate) emit('update:indeterminate', false)
      emit('update:modelValue', next)
    }
    return () => {
      const { colors, space, control } = theme.value
      const on = props.modelValue || props.indeterminate
      return h(
        'press',
        {
          direction: 'row',
          align: 'center',
          gap: space.md,
          minHeight: control.sm.height,
          paddingY: space.xs,
          ...sizing(props, shrink.value),
          opacity: props.disabled ? 0.45 : 1,
          disabled: props.disabled || undefined,
          focusColor: colors.primary,
          role: 'checkbox',
          state: props.indeterminate ? 'mixed' : props.modelValue ? 'checked' : 'unchecked',
          ...hostAttrs(
            'MCheckbox',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
          // The Mac reads a mixed state; Windows does not report it yet, so it goes in the name.
          label:
            props.indeterminate && target === 'windows'
              ? `${props.label}, ${props.indeterminateLabel}`
              : props.label,
          onPress: toggle,
        },
        [
          h(
            'view',
            {
              layout: 'layers',
              width: 24,
              height: 24,
              radius: 7,
              shrink: 0,
              borderWidth: 2,
              borderColor: on ? colors.primary : colors.muted,
              backgroundColor: on ? colors.primary : colors.surface,
            },
            [
              h(MIcon, {
                name: props.indeterminate ? 'minus' : 'check',
                size: 16,
                tone: 'onPrimary',
                motionSurface: mark,
                native: centred,
              }),
            ],
          ),
          captions(theme.value, target, props.label, props.helperText),
        ],
      )
    }
  },
})

/** An immediate on and off: the thumb travels along its track. */
export const MSwitch = defineComponent({
  name: 'MSwitch',
  inheritAttrs: false,
  props: switchProps,
  emits: switchEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const { target } = useDesktopHost().backend
    const thumb = useNode()
    const offset = () => (props.modelValue ? 24 : 4)
    useSlide(thumb, offset)
    return () => {
      const { colors, space, control } = theme.value
      const on = props.modelValue
      return h(
        'press',
        {
          direction: 'row',
          align: 'center',
          gap: space.md,
          minHeight: control.sm.height,
          paddingY: space.xs,
          ...sizing(props, shrink.value),
          opacity: props.disabled ? 0.45 : 1,
          disabled: props.disabled || undefined,
          focusColor: colors.primary,
          role: 'switch',
          state: on ? 'checked' : 'unchecked',
          ...hostAttrs(
            'MSwitch',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
          label: props.label,
          onPress: () => {
            if (!props.disabled) emit('update:modelValue', !props.modelValue)
          },
        },
        [
          captions(theme.value, target, props.label, props.helperText, 1),
          h(
            'view',
            {
              layout: 'layers',
              width: 52,
              height: 32,
              radius: 16,
              shrink: 0,
              backgroundColor: on ? colors.primary : colors.muted,
            },
            [
              h('view', {
                ref: thumb,
                width: 24,
                height: 24,
                radius: 12,
                justifySelf: 'start',
                alignSelf: 'center',
                offsetX: offset(),
                backgroundColor: on ? colors.onPrimary : colors.surface,
                shadow: shadowValue({
                  x: 0,
                  y: 1,
                  blur: 3,
                  spread: 0,
                  color: 'rgba(0, 0, 0, 0.2)',
                }),
              }),
            ],
          ),
        ],
      )
    }
  },
})

/** One choice among several. The group is one tab stop; arrow keys move and select. */
export const MRadioGroup = defineComponent({
  name: 'MRadioGroup',
  inheritAttrs: false,
  props: radioGroupProps,
  emits: radioGroupEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const { target } = useDesktopHost().backend
    const request = (option: ChoiceOption) => {
      if (canChoose(option, props.modelValue, props.disabled))
        emit('update:modelValue', option.value)
    }
    const roving = useRoving(() => ({ options: props.options, value: props.modelValue }), request)
    const key = (option: ChoiceOption, event: KeyEvent) => {
      if (props.disabled || option.disabled || event.mod || event.alt) return false
      const next = segmentedFocusTarget(props.options, option.value, event.key)
      if (!next) return false
      roving.move(next)
      return true
    }
    return () => {
      validateChoices(props.options, props.modelValue)
      const { colors, space, control } = theme.value
      const stop = roving.stop()
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: space.sm,
          ...sizing(props, shrink.value),
          opacity: props.disabled ? 0.45 : 1,
          role: 'group',
          ...hostAttrs(
            'MRadioGroup',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
          label: props.label,
        },
        [
          captions(theme.value, target, props.label, props.helperText),
          ...props.options.map((option) => {
            const id = choiceKey(option.value)
            const selected = option.value === props.modelValue
            return h(
              'press',
              {
                key: id,
                ref: roving.bind(id),
                direction: 'row',
                align: 'center',
                gap: space.md,
                minHeight: control.sm.height,
                paddingY: space.xs,
                opacity: option.disabled && !props.disabled ? 0.45 : 1,
                disabled: props.disabled || option.disabled || undefined,
                focusable: id === stop ? undefined : false,
                focusColor: colors.primary,
                role: 'radio',
                state: selected ? 'checked' : 'unchecked',
                label: option.label,
                onPress: () => request(option),
                onKey: (event: KeyEvent) => key(option, event),
              },
              [
                h(
                  'view',
                  {
                    layout: 'layers',
                    width: 24,
                    height: 24,
                    radius: 12,
                    shrink: 0,
                    borderWidth: 2,
                    borderColor: selected ? colors.primary : colors.muted,
                  },
                  [
                    h('view', {
                      width: 12,
                      height: 12,
                      radius: 6,
                      ...centred,
                      backgroundColor: colors.primary,
                      opacity: selected ? 1 : 0,
                    }),
                  ],
                ),
                captions(theme.value, target, option.label, option.helperText),
              ],
            )
          }),
        ],
      )
    }
  },
})

/** A few choices side by side, as wide as each other. The application owns the selection. */
export const MSegmentedControl = defineComponent({
  name: 'MSegmentedControl',
  inheritAttrs: false,
  props: segmentedProps,
  emits: segmentedEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const { target } = useDesktopHost().backend
    const request = (option: ChoiceOption) => {
      if (canChoose(option, props.modelValue, props.disabled))
        emit('update:modelValue', option.value)
    }
    const roving = useRoving(() => ({ options: props.options, value: props.modelValue }), request)
    const key = (option: ChoiceOption, event: KeyEvent) => {
      if (props.disabled || option.disabled || event.mod || event.alt) return false
      const next = segmentedFocusTarget(props.options, option.value, event.key)
      if (!next) return false
      roving.move(next)
      return true
    }
    return () => {
      validateSegments(props.options, props.modelValue, props.label)
      const { colors, radius, control } = theme.value
      const stop = roving.stop()
      const inner = Math.max(0, radius.md - 4)
      return h(
        'view',
        {
          layout: 'grid',
          columns: Math.max(1, props.options.length),
          gap: 4,
          paddingX: 4,
          paddingY: 4,
          radius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.elevated,
          ...sizing(props, shrink.value),
          opacity: props.disabled ? 0.45 : 1,
          ...hostAttrs(
            'MSegmentedControl',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
          label: props.label,
        },
        props.options.map((option) => {
          const id = choiceKey(option.value)
          const selected = option.value === props.modelValue
          return h(
            'press',
            {
              key: id,
              ref: roving.bind(id),
              direction: 'row',
              justify: 'center',
              align: 'center',
              minHeight: control.sm.height - 8,
              paddingX: 8,
              paddingY: 6,
              radius: inner,
              backgroundColor: selected ? colors.primarySoft : undefined,
              opacity: option.disabled && !props.disabled ? 0.45 : 1,
              disabled: props.disabled || option.disabled || undefined,
              focusable: id === stop ? undefined : false,
              focusColor: colors.primary,
              role: 'radio',
              state: selected ? 'checked' : 'unchecked',
              label: option.label,
              onPress: () => request(option),
              onKey: (event: KeyEvent) => key(option, event),
            },
            [
              h('text', {
                text: option.label,
                ...typography(theme.value, target, 'body', '600'),
                color: selected ? colors.primary : colors.text,
                textAlign: 'center',
                shrink: 1,
                accessibilityHidden: true,
              }),
            ],
          )
        }),
      )
    }
  },
})
