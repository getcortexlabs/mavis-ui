import { computed, defineComponent, h, shallowRef, watch, type SlotsType } from 'vue'
import {
  canChoose,
  choiceKey,
  resolveSpace,
  tabScrollOffset,
  validateTabs,
  type ChoiceValue,
  type TabOption,
  type TabPanelProps,
} from '@getcortexlabs/mavis-core'
import { tabsEmits, tabsProps, useLayoutShrink, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { boxProps, hostAttrs, typography } from '../style.js'
import { useRoving } from './roving.js'

export const MTabs = defineComponent({
  name: 'MTabs',
  inheritAttrs: false,
  props: tabsProps,
  emits: tabsEmits,
  slots: Object as SlotsType<{ default: TabPanelProps }>,
  setup(props, { attrs, emit, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const shrink = useLayoutShrink()
    const track = useNode()
    const selected = computed(() => {
      validateTabs(props.tabs, props.modelValue, props.label)
      return props.tabs.find((tab) => tab.value === props.modelValue)
    })
    // Visited panels stay mounted and hidden while `keepAlive` holds them, keyed by value.
    const kept = shallowRef(new Map<string, ChoiceValue>())
    watch(
      () => [props.keepAlive, props.modelValue, props.tabs.map((tab) => choiceKey(tab.value))],
      () => {
        const next = new Map<string, ChoiceValue>()
        if (props.keepAlive) {
          const listed = new Set(props.tabs.map((tab) => choiceKey(tab.value)))
          for (const [key, value] of kept.value) if (listed.has(key)) next.set(key, value)
          if (selected.value) next.set(choiceKey(selected.value.value), selected.value.value)
        }
        kept.value = next
      },
      { immediate: true, flush: 'pre' },
    )
    function reveal(node: NativeNode) {
      const scroll = track.value
      if (!scroll?.frame || !node.frame) return
      const offset = host.backend.scrollOffset(scroll).x
      const next = tabScrollOffset(node.frame.x, node.frame.width, offset, scroll.frame.width)
      if (Math.abs(next - offset) > 0.5) host.backend.scrollTo(scroll, next, 0)
    }
    const roving = useRoving(host, {
      items: () => props.tabs.map((tab) => ({ key: choiceKey(tab.value), disabled: tab.disabled })),
      current: () => (props.modelValue === null ? undefined : choiceKey(props.modelValue)),
      disabled: () => props.disabled,
      axis: 'x',
      reveal,
    })
    function request(tab: TabOption) {
      if (canChoose(tab, props.modelValue, props.disabled)) emit('update:modelValue', tab.value)
    }
    return () => {
      const active = selected.value
      const { colors } = theme.value
      const target = host.backend.target
      const box = boxProps(
        theme.value,
        { width: props.width, grow: props.grow, shrink: props.shrink },
        shrink.value,
      )
      const panel = (value: ChoiceValue, shown: boolean) => {
        const tab = props.tabs.find((entry) => entry.value === value)!
        return h(
          'view',
          {
            key: choiceKey(value),
            direction: 'column',
            align: 'stretch',
            hidden: !shown || undefined,
            role: 'group',
            label: tab.label,
          },
          slots.default?.({ value }),
        )
      }
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'md'),
          width: box.width,
          grow: box.grow,
          shrink: box.shrink,
          ...hostAttrs('MTabs', props, attrs),
        },
        [
          h('view', { key: 'tabs', direction: 'column', align: 'stretch' }, [
            h(
              'scroll',
              {
                ref: track,
                scroll: 'x',
                direction: 'row',
                align: 'stretch',
                gap: resolveSpace(theme.value, 'xs'),
                role: 'tablist',
                label: props.label,
              },
              props.tabs.map((tab) => {
                const key = choiceKey(tab.value)
                const current = tab.value === active?.value
                const disabled = props.disabled || tab.disabled
                return h(
                  'press',
                  {
                    key,
                    ref: roving.bind(key),
                    direction: 'column',
                    align: 'stretch',
                    gap: 6,
                    paddingTop: resolveSpace(theme.value, 'sm'),
                    paddingX: 12,
                    shrink: 0,
                    opacity: disabled ? 0.45 : 1,
                    disabled: disabled || undefined,
                    focusable: roving.stop.value === key ? undefined : false,
                    focusColor: colors.primary,
                    role: 'tab',
                    state: current ? 'checked' : 'unchecked',
                    label: tab.label,
                    onPress: () => request(tab),
                    onKey: (event: KeyEvent) => roving.onKey(key, event),
                  },
                  [
                    h('text', {
                      text: tab.label,
                      ...typography(theme.value, target, 'body', current ? '600' : undefined),
                      color: current ? colors.primary : colors.muted,
                      textAlign: 'center',
                      maxLines: 1,
                      accessibilityHidden: true,
                    }),
                    h('view', {
                      height: 2,
                      radius: 1,
                      backgroundColor: current ? colors.primary : undefined,
                      accessibilityHidden: true,
                    }),
                  ],
                )
              }),
            ),
            h('view', { height: 1, backgroundColor: colors.border, accessibilityHidden: true }),
          ]),
          ...(props.keepAlive
            ? props.tabs
                .filter((tab) => kept.value.has(choiceKey(tab.value)))
                .map((tab) => panel(tab.value, tab.value === active?.value))
            : active
              ? [panel(active.value, true)]
              : []),
        ],
      )
    }
  },
})
