import { computed, defineComponent, h, nextTick, ref, watch } from 'vue'
import {
  colorHex,
  colorHsv,
  hsvColor,
  parseColor,
  readableInk,
  resolveRadius,
  resolveSpace,
  type HsvColor,
} from '@getcortexlabs/mavis-core'
import { colorPickerProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent, KeyEvent } from '../node.js'
import { hostAttrs, typography } from '../style.js'
import { MInput } from './MInput.js'

const steps: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
}

/** One channel of the colour: a track that follows a drag and the arrow keys. */
const Channel = defineComponent({
  name: 'MavisColorChannel',
  props: {
    label: { type: String, required: true },
    value: { type: Number, required: true },
    max: { type: Number, required: true },
    unit: { type: String, default: '%' },
    disabled: Boolean,
  },
  emits: { change: (_value: number) => true },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const track = useNode()
    function set(value: number) {
      const next = Math.round(Math.max(0, Math.min(props.max, value)))
      if (!props.disabled && next !== props.value) emit('change', next)
    }
    return () => {
      const target = host.backend.target
      const { colors } = theme.value
      const share = Math.max(0, Math.min(1, props.value / props.max))
      const text = `${props.value}${props.unit}`
      const caption = typography(theme.value, target, 'caption')
      return h('view', { direction: 'column', align: 'stretch', gap: 4 }, [
        h('view', { direction: 'row', justify: 'between', gap: 8 }, [
          h('text', {
            text: props.label,
            ...caption,
            color: colors.text,
            accessibilityHidden: true,
          }),
          h('text', { text, ...caption, color: colors.muted, accessibilityHidden: true }),
        ]),
        h(
          'press',
          {
            ref: track,
            direction: 'row',
            align: 'center',
            height: 22,
            radius: 11,
            disabled: props.disabled || undefined,
            focusColor: colors.primary,
            label: `${props.label} ${text}`,
            onDrag: (event: DragEvent) => {
              const width = track.value?.frame?.width
              if (width && event.phase !== 'cancel') set((event.x / width) * props.max)
            },
            onKey: (event: KeyEvent) => {
              if (event.mod || event.alt) return false
              if (event.key === 'Home') set(0)
              else if (event.key === 'End') set(props.max)
              else if (event.key in steps) set(props.value + steps[event.key]!)
              else return false
              return true
            },
          },
          [
            h('view', {
              width: 0,
              grow: share,
              height: 6,
              radius: 3,
              backgroundColor: props.disabled ? colors.muted : colors.primary,
            }),
            h('view', {
              width: 18,
              height: 18,
              radius: 9,
              shrink: 0,
              backgroundColor: colors.surface,
              borderWidth: 2,
              borderColor: props.disabled ? colors.border : colors.primary,
            }),
            h('view', {
              width: 0,
              grow: 1 - share,
              height: 6,
              radius: 3,
              backgroundColor: colors.border,
            }),
          ],
        ),
      ])
    }
  },
})

export const MColorPicker = defineComponent({
  name: 'MColorPicker',
  inheritAttrs: false,
  props: colorPickerProps,
  emits: { 'update:modelValue': (_color: string) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const color = computed(() => {
      const parsed = parseColor(props.modelValue)
      if (!parsed) throw new TypeError('MColorPicker modelValue must be HEX or RGB(A).')
      return parsed
    })
    // A grey has no hue of its own: the last one chosen stays on its channel.
    const hue = ref(colorHsv(color.value).h)
    const hsv = computed(() => {
      const value = colorHsv(color.value)
      return { ...value, h: value.s && value.v ? value.h : hue.value }
    })
    const draft = ref(props.modelValue)
    const invalid = ref(false)
    watch(
      () => props.modelValue,
      () => {
        draft.value = props.modelValue
        invalid.value = false
        if (hsv.value.s && hsv.value.v) hue.value = hsv.value.h
      },
    )
    const blocked = () => props.disabled || props.readonly
    function choose(value: string) {
      if (blocked()) return
      const parsed = parseColor(value)
      invalid.value = !parsed
      if (!parsed) return
      emit('update:modelValue', colorHex(parsed, props.alpha))
      void nextTick(() => {
        draft.value = props.modelValue
      })
    }
    function channel(key: keyof HsvColor, value: number) {
      if (blocked()) return
      if (key === 'h') hue.value = value
      choose(
        colorHex(hsvColor({ ...hsv.value, [key]: key === 'a' ? value / 100 : value }), props.alpha),
      )
    }
    return () => {
      const target = host.backend.target
      const { colors } = theme.value
      const current = colorHex(color.value, props.alpha)
      const ink = readableInk({ ...color.value, a: 1 })
      const channels = [
        ['h', props.hueLabel, 360, '°'],
        ['s', props.saturationLabel, 100, '%'],
        ['v', props.brightnessLabel, 100, '%'],
        ...(props.alpha ? [['a', props.alphaLabel, 100, '%']] : []),
      ] as [keyof HsvColor, string, number, string][]
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'md'),
          role: 'group',
          ...hostAttrs('MColorPicker', { id: props.id, accessibilityLabel: props.label }, attrs),
        },
        [
          h('text', {
            text: props.label,
            ...typography(theme.value, target, 'heading'),
            color: colors.text,
            accessibilityHidden: true,
          }),
          h(
            'view',
            {
              direction: 'column',
              justify: 'between',
              gap: 4,
              height: 112,
              paddingX: resolveSpace(theme.value, 'lg'),
              paddingY: resolveSpace(theme.value, 'lg'),
              radius: resolveRadius(theme.value, 'lg'),
              backgroundColor: colorHex(color.value, true),
              borderWidth: 1,
              borderColor: colors.border,
              accessibilityHidden: true,
            },
            [
              h('text', {
                text: 'Aa',
                ...typography(theme.value, target, 'title', '700'),
                color: ink,
              }),
              h('text', {
                text: current,
                ...typography(theme.value, target, 'caption', '600'),
                color: ink,
              }),
            ],
          ),
          h(MInput, {
            label: props.colorLabel,
            modelValue: draft.value,
            disabled: props.disabled,
            readonly: props.readonly,
            error: invalid.value ? props.invalidLabel : '',
            autocorrect: false,
            'onUpdate:modelValue': (value: string) => {
              draft.value = value
              const parsed = parseColor(value)
              invalid.value = !parsed
              if (parsed && !blocked()) emit('update:modelValue', colorHex(parsed, props.alpha))
            },
            onBlur: () => {
              if (!invalid.value) draft.value = props.modelValue
            },
          }),
          ...channels.map(([key, label, max, unit]) =>
            h(Channel, {
              key,
              label,
              max,
              unit,
              value: key === 'a' ? Math.round(hsv.value.a * 100) : Math.round(hsv.value[key]),
              disabled: blocked(),
              onChange: (value: number) => channel(key, value),
            }),
          ),
          h('text', {
            text: props.paletteLabel,
            ...typography(theme.value, target, 'caption'),
            color: colors.text,
            accessibilityHidden: true,
          }),
          h(
            'view',
            { direction: 'row', wrap: true, gap: 6, role: 'group', label: props.paletteLabel },
            props.palette.map((value, index) => {
              const parsed = parseColor(value)
              if (!parsed) throw new TypeError('Invalid palette color.')
              const hex = colorHex(parsed, props.alpha)
              const selected = hex === current
              return h(
                'press',
                {
                  key: `${index}:${value}`,
                  direction: 'row',
                  align: 'center',
                  gap: 6,
                  paddingX: 8,
                  paddingY: 5,
                  radius: resolveRadius(theme.value, 'sm'),
                  backgroundColor: selected ? colors.primarySoft : colors.elevated,
                  borderWidth: selected ? 2 : 0,
                  borderColor: colors.primary,
                  opacity: blocked() ? 0.45 : 1,
                  disabled: blocked() || undefined,
                  focusColor: colors.primary,
                  role: 'radio',
                  state: selected ? 'checked' : 'unchecked',
                  label: hex,
                  onPress: () => choose(value),
                },
                [
                  h('view', {
                    width: 18,
                    height: 18,
                    radius: 9,
                    shrink: 0,
                    backgroundColor: hex,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }),
                  h('text', {
                    text: hex,
                    ...typography(theme.value, target, 'caption', selected ? '600' : undefined),
                    color: colors.text,
                    accessibilityHidden: true,
                  }),
                ],
              )
            }),
          ),
        ],
      )
    }
  },
})
