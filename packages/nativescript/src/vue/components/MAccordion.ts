import {
  defineComponent,
  h,
  mergeProps,
  onBeforeUnmount,
  watch,
  type SlotsType,
} from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { animate } from '@rafaelaugusto/jolt'
import {
  useButtonAction,
  accordionProps,
  accordionEmits,
  createDisclosureMarks,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import {
  choiceKey,
  momentMotion,
  momentStagger,
  validateAccordion,
  toggleAccordion,
  type AccordionPanelProps,
} from '@getcortexlabs/mavis-core'
import { MColumn } from './layout.js'
import { MListItem } from './MListItem.js'
import { MIcon } from './MIcon.js'
import { MReveal } from './MReveal.js'
import { MSeparator } from './MSeparator.js'

const { Chevron, Leading } = createDisclosureMarks(MIcon)

export const MAccordion = defineComponent({
  name: 'MAccordion',
  inheritAttrs: false,
  props: accordionProps,
  emits: accordionEmits,
  slots: Object as SlotsType<{ default: AccordionPanelProps }>,
  setup(props, { attrs, emit, slots }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const arrivals = new Map<View, ReturnType<typeof animate>>()
    let changed = false
    watch(
      () => props.modelValue,
      () => {
        changed = true
      },
      { flush: 'sync' },
    )
    function arrive(event: EventData) {
      if (!changed) return
      const view = event.object as View
      const { keyframes, transition } = momentMotion(theme.value, 'arrive')
      arrivals.get(view)?.stop()
      arrivals.set(
        view,
        animate(view, keyframes, { ...transition, delay: momentStagger(theme.value, 1) }),
      )
    }
    function leave(event: EventData) {
      const view = event.object as View
      arrivals.get(view)?.stop()
      arrivals.delete(view)
    }
    onBeforeUnmount(() => {
      for (const arrival of arrivals.values()) arrival.stop()
      arrivals.clear()
    })
    return () => {
      validateAccordion(
        props.items,
        props.modelValue,
        props.multiple,
        props.label,
        props.expandedLabel,
        props.collapsedLabel,
      )
      const { colors } = theme.value
      return h(
        MColumn,
        mergeProps(attrs, {
          id: props.id,
          width: props.width,
          grow: props.grow,
          shrink: props.shrink,
          accessibilityHidden: props.accessibilityHidden,
          gap: 'sm',
        }),
        {
          default: () =>
            props.items.map((item) => {
              const expanded = props.modelValue.includes(item.value)
              return h(
                MColumn,
                {
                  key: choiceKey(item.value),
                  radius: 'md',
                  backgroundColor: colors.surface,
                  style: {
                    borderWidth: 1,
                    borderColor: expanded ? colors.primarySoft : colors.border,
                  },
                },
                {
                  default: () => [
                    h(
                      MListItem,
                      {
                        title: item.title,
                        description: item.description,
                        interactive: true,
                        disabled: props.disabled || item.disabled,
                        accessibilityHidden: props.accessibilityHidden,
                        accessibilityHint: props.label,
                        accessibilityValue: expanded ? props.expandedLabel : props.collapsedLabel,
                        onClick() {
                          const next = toggleAccordion(
                            item,
                            props.modelValue,
                            props.multiple,
                            props.disabled,
                          )
                          if (next) emit('update:modelValue', next)
                        },
                      },
                      {
                        ...(item.icon
                          ? {
                              leading: () => h(Leading, { name: item.icon!, expanded }),
                            }
                          : {}),
                        trailing: () => h(Chevron, { expanded }),
                      },
                    ),
                    h(
                      MReveal,
                      {
                        show: expanded,
                        padding: 'md',
                        gap: 'md',
                        style: { paddingTop: 0 },
                        accessibilityHidden: props.accessibilityHidden,
                      },
                      {
                        default: () => [
                          h(MSeparator),
                          h(
                            MColumn,
                            { gap: 'md', onLoaded: arrive, onUnloaded: leave },
                            { default: () => slots.default?.({ item }) },
                          ),
                        ],
                      },
                    ),
                  ],
                },
              )
            }),
        },
      )
    }
  },
})
