import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  canChoose,
  choiceKey,
  segmentGap,
  segmentWords,
  segmentedColumns,
  segmentedFocusTarget,
  segmentedTracks,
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
import type { KeyEvent, NativeNode } from '../node.js'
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

/** The padding around a segment and around the control, across the row. */
const segmentPadding = 8
const trackPadding = 4

/**
 * A few choices side by side, as wide as each other. The application owns the selection. With
 * `wrap`, the segments flow onto even rows when one row cannot show every word of every label.
 */
export const MSegmentedControl = defineComponent({
  name: 'MSegmentedControl',
  inheritAttrs: false,
  props: segmentedProps,
  emits: segmentedEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const host = useDesktopHost()
    const { target } = host.backend
    const grid = useNode()
    /** One unseen text per word of the labels, measured to know the narrowest a segment can be. */
    const words = new Map<string, NativeNode>()
    /** Segments per row once measured; until then, every segment shares one row. */
    const columns = ref(0)
    let measured: { key: string; widest: number } | undefined
    /** The widest word, measured again only when the words or their font change. */
    function widest() {
      const key = JSON.stringify([
        typography(theme.value, target, 'body', '600'),
        [...words.keys()],
      ])
      if (measured?.key !== key) {
        let width = 0
        for (const word of words.values())
          width = Math.max(width, word.measure?.(Infinity).width ?? 0)
        measured = { key, widest: width }
      }
      return measured.widest
    }
    function fit() {
      if (!props.wrap) {
        columns.value = 0
        return
      }
      const width = grid.value?.frame?.width
      const word = widest()
      if (!width || !word) return
      const next = segmentedColumns(
        props.options.length,
        width - 2 * trackPadding,
        word + 2 * segmentPadding,
      )
      if (next !== columns.value) columns.value = next
    }
    let stopFit: (() => void) | undefined
    onMounted(() => {
      stopFit = host.onLayout(fit)
    })
    onBeforeUnmount(() => stopFit?.())
    watch(() => props.wrap, fit)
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
      const count = props.options.length
      const per =
        props.wrap && columns.value && count > 1
          ? Math.ceil(count / Math.ceil(count / Math.min(columns.value, count)))
          : count
      const { tracks, spans } = segmentedTracks(count, per)
      const font = typography(theme.value, target, 'body', '600')
      return h(
        'view',
        {
          ref: grid,
          layout: 'grid',
          columns: Math.max(1, tracks),
          gap: segmentGap,
          paddingX: trackPadding,
          paddingY: trackPadding,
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
        [
          ...props.options.map((option, position) => {
            const id = choiceKey(option.value)
            const selected = option.value === props.modelValue
            return h(
              'press',
              {
                key: id,
                ref: roving.bind(id),
                span: spans[position],
                direction: 'row',
                justify: 'center',
                align: 'center',
                minHeight: control.sm.height - 8,
                paddingX: segmentPadding,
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
                  ...font,
                  color: selected ? colors.primary : colors.text,
                  textAlign: 'center',
                  shrink: 1,
                  accessibilityHidden: true,
                }),
              ],
            )
          }),
          ...(props.wrap
            ? [
                h(
                  'view',
                  {
                    key: 'words',
                    absolute: true,
                    passthrough: true,
                    opacity: 0,
                    accessibilityHidden: true,
                  },
                  [...new Set(props.options.flatMap((option) => segmentWords(option.label)))].map(
                    (word) =>
                      h('text', {
                        key: word,
                        ref: (node: unknown) => {
                          if (node) words.set(word, node as NativeNode)
                          else words.delete(word)
                        },
                        text: word,
                        ...font,
                        maxLines: 1,
                        accessibilityHidden: true,
                      }),
                  ),
                ),
              ]
            : []),
        ],
      )
    }
  },
})
