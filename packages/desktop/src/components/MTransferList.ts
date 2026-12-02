import { defineComponent, h, nextTick, ref, watch } from 'vue'
import {
  choiceKey,
  resolveRadius,
  resolveSpace,
  transferValues,
  validateChoices,
  type ChoiceValue,
} from '@getcortexlabs/mavis-core'
import { transferListProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import { hostAttrs, typography } from '../style.js'
import { MButton } from './actions.js'
import { MInput } from './MInput.js'
import { optionRow } from './field.js'

export const MTransferList = defineComponent({
  name: 'MTransferList',
  inheritAttrs: false,
  props: transferListProps,
  emits: { 'update:modelValue': (_values: ChoiceValue[]) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const checked = ref<ChoiceValue[]>([])
    const search = ref(['', ''])
    watch(
      () => [props.options, props.modelValue],
      () => {
        checked.value = checked.value.filter((value) =>
          props.options.some((option) => option.value === value && !option.disabled),
        )
      },
      { deep: true },
    )
    const side = (selected: boolean) =>
      props.options.filter((option) => props.modelValue.includes(option.value) === selected)
    const visibleSide = (selected: boolean) =>
      side(selected).filter((option) =>
        option.label.toLowerCase().includes(search.value[Number(selected)]!.trim().toLowerCase()),
      )
    function move(selected: boolean) {
      if (props.disabled) return
      const values = side(selected)
        .filter((option) => checked.value.includes(option.value) && !option.disabled)
        .map((option) => option.value)
      emit(
        'update:modelValue',
        transferValues(props.options, props.modelValue, values, selected ? 'remove' : 'add'),
      )
      void nextTick(() => {
        checked.value = checked.value.filter(
          (value) => !values.includes(value) || props.modelValue.includes(value) === selected,
        )
      })
    }
    function check(value: ChoiceValue) {
      checked.value = checked.value.includes(value)
        ? checked.value.filter((entry) => entry !== value)
        : [...checked.value, value]
    }
    return () => {
      validateChoices(props.options, null)
      const target = host.backend.target
      const { colors } = theme.value
      const space = resolveSpace(theme.value, 'md')
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: space,
          role: 'group',
          ...hostAttrs('MTransferList', { id: props.id, accessibilityLabel: props.label }, attrs),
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
            { direction: 'row', wrap: true, align: 'stretch', gap: space },
            [false, true].map((selected, index) => {
              const label = selected ? props.selectedLabel : props.availableLabel
              const visible = visibleSide(selected)
              return h(
                'view',
                {
                  key: index,
                  direction: 'column',
                  align: 'stretch',
                  gap: resolveSpace(theme.value, 'sm'),
                  paddingX: space,
                  paddingY: space,
                  minWidth: 240,
                  width: 0,
                  grow: 1,
                  radius: resolveRadius(theme.value, theme.value.components.card.radius),
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  role: 'group',
                  label,
                },
                [
                  h('view', { direction: 'row', align: 'center', gap: 8 }, [
                    h('text', {
                      text: label,
                      ...typography(theme.value, target, 'heading'),
                      color: colors.text,
                      heading: true,
                    }),
                    h(
                      'view',
                      {
                        paddingX: 8,
                        paddingY: 2,
                        radius: 999,
                        backgroundColor: colors.primarySoft,
                      },
                      [
                        h('text', {
                          text: String(side(selected).length),
                          ...typography(theme.value, target, 'caption', '700'),
                          color: colors.primary,
                        }),
                      ],
                    ),
                  ]),
                  h(MInput, {
                    label: `${props.searchLabel}: ${label}`,
                    disabled: props.disabled,
                    modelValue: search.value[index],
                    'onUpdate:modelValue': (value: string) => {
                      search.value[index] = value
                    },
                  }),
                  ...visible.map((option) =>
                    optionRow(theme.value, target, {
                      key: choiceKey(option.value),
                      label: option.label,
                      helperText: option.helperText,
                      selected: checked.value.includes(option.value),
                      active: false,
                      disabled: props.disabled || Boolean(option.disabled),
                      mark: 'box',
                      role: 'checkbox',
                      track: () => {},
                      onPress: () => {
                        if (!props.disabled && !option.disabled) check(option.value)
                      },
                    }),
                  ),
                  visible.length
                    ? null
                    : h('text', {
                        text: props.emptyLabel,
                        ...typography(theme.value, target, 'body'),
                        color: colors.muted,
                      }),
                  h(MButton, {
                    text: selected ? props.removeLabel : props.addLabel,
                    variant: 'secondary',
                    disabled:
                      props.disabled ||
                      !side(selected).some(
                        (option) => !option.disabled && checked.value.includes(option.value),
                      ),
                    onClick: () => move(selected),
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
