import {
  useComponentSelection,
  useComponentLayout,
  useComponentMoment,
} from './component-motion.js'
import {
  defineComponent,
  h,
  inject,
  mergeProps,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { choiceKey } from '../choice.js'
import { validateNavigation, type NavigationItem } from '../collections.js'
import type { MotionSurface } from '../experimental.js'
import { appBarProps, tabBarProps } from './navigation-props.js'
import { navigationKey } from './navigation.js'
import { useMavisTheme } from './theme.js'

export function createNavigationControls(
  ui: {
    Box: Component
    Row: Component
    Column: Component
    Text: Component
    Button: Component
    Badge: Component
    Icon: Component
  },
  platform: 'web' | 'native',
) {
  const MAppBar = defineComponent({
    name: 'MAppBar',
    inheritAttrs: false,
    props: appBarProps,
    emits: { back: () => true, error: (_error: unknown) => true },
    setup(props, { attrs, slots, emit }) {
      const navigation = inject(navigationKey, undefined)
      const { theme } = useMavisTheme()
      async function back() {
        try {
          const navigate = props.navigateBack ?? navigation?.back
          if (!navigate) throw new Error('MAppBar back requires navigation or navigateBack.')
          await navigate()
          emit('back')
        } catch (error) {
          emit('error', error)
        }
      }
      return () => {
        if (!props.title.trim()) throw new TypeError('App bars require a title.')
        return h(
          ui.Row,
          mergeProps(
            {
              id: props.id,
              padding: 'md',
              gap: 'md',
              shrink: 0,
              backgroundColor: theme.value.colors.surface,
            },
            attrs,
            platform === 'web'
              ? { role: 'group', 'aria-label': props.title, class: 'm-app-bar' }
              : {},
          ),
          () => [
            props.back
              ? h(ui.Button, {
                  icon: 'arrow-left',
                  accessibilityLabel: props.backLabel,
                  variant: 'ghost',
                  onClick: back,
                })
              : null,
            slots.leading?.(),
            h(ui.Column, { grow: 1, shrink: 1, gap: 'xs' }, () => [
              h(ui.Text, { text: props.title, variant: 'heading', as: 'h1' }),
              props.subtitle
                ? h(ui.Text, { text: props.subtitle, variant: 'caption', tone: 'muted' })
                : null,
            ]),
            slots.actions?.(),
          ],
        )
      }
    },
  })
  const pill = { width: 64, height: 32 }
  const Destination = defineComponent({
    name: 'MTabBarDestination',
    inheritAttrs: false,
    props: {
      item: { type: Object as PropType<NavigationItem>, required: true as const },
      current: Boolean,
      disabled: Boolean,
      currentLabel: { type: String, required: true as const },
      marker: { type: Object as PropType<MotionSurface>, required: true as const },
    },
    emits: { error: (_error: unknown) => true },
    setup(props, { emit }) {
      const { theme } = useMavisTheme()
      const arrival = useComponentMoment(
        () => props.current,
        (current) => (current ? 'bump' : false),
      )
      return () => {
        const { item, current } = props
        const tone = current ? 'primary' : 'muted'
        return h(
          ui.Button,
          {
            grow: 1,
            shrink: 1,
            href: item.href,
            navigate: item.navigate,
            disabled: props.disabled || item.disabled,
            variant: 'ghost',
            accessibilityLabel: `${item.label}${item.badge !== undefined ? ` ${item.badge}` : ''}${current && platform === 'native' ? `. ${props.currentLabel}` : ''}`,
            ...(platform === 'web'
              ? { 'aria-current': current ? 'page' : undefined, class: 'm-tab-bar-item' }
              : {}),
            onError: (error: unknown) => emit('error', error),
          },
          {
            leading: () => {
              const mark = h(ui.Box, pill, () => [
                current
                  ? h(ui.Box, {
                      ...pill,
                      radius: 'full',
                      backgroundColor: theme.value.colors.primarySoft,
                      motionSurface: props.marker,
                      accessibilityHidden: true,
                      ...(platform === 'web' ? { class: 'm-tab-bar-marker' } : {}),
                    })
                  : null,
                h(ui.Row, { ...pill, align: 'center', justify: 'center' }, () =>
                  h(ui.Icon, {
                    name: item.icon ?? 'circle',
                    tone,
                    motionSurface: arrival.surface,
                  }),
                ),
                item.badge !== undefined
                  ? h(ui.Row, { ...pill, align: 'start', justify: 'end' }, () =>
                      h(ui.Badge, {
                        text: String(item.badge),
                        size: 'sm',
                        tone: 'primary',
                        accessibilityHidden: true,
                      }),
                    )
                  : null,
              ])
              const label = h(ui.Text, {
                text: item.label,
                variant: 'caption',
                weight: '600',
                align: 'center',
                tone,
              })
              // Web keeps the visible text in the order of the accessible name: label, then count.
              return platform === 'web'
                ? h(
                    ui.Column,
                    { gap: 'xs', align: 'center', style: { flexDirection: 'column-reverse' } },
                    () => [label, ' ', mark],
                  )
                : h(ui.Column, { gap: 'xs', align: 'center' }, () => [mark, label])
            },
          },
        )
      }
    },
  })
  const MTabBar = defineComponent({
    name: 'MTabBar',
    inheritAttrs: false,
    props: tabBarProps,
    emits: { error: (_error: unknown) => true },
    setup(props, { attrs, emit }) {
      const { theme } = useMavisTheme()
      const selection = useComponentSelection(() => props.modelValue)
      return () => {
        validateNavigation(props.items)
        if (!props.label.trim()) throw new TypeError('Tab bars require a navigation label.')
        return h(
          ui.Row,
          mergeProps(
            {
              id: props.id,
              motionRegion: selection.region,
              gap: 'xs',
              padding: 'sm',
              shrink: 0,
              backgroundColor: theme.value.colors.surface,
            },
            attrs,
            platform === 'web'
              ? {
                  role: 'navigation',
                  'aria-label': props.label,
                  class: 'm-tab-bar',
                  style: props.safeArea
                    ? {
                        paddingBottom:
                          'max(var(--m-tab-padding, 8px), env(safe-area-inset-bottom))',
                      }
                    : undefined,
                }
              : { accessibilityLabel: props.label },
          ),
          () =>
            props.items.map((item) =>
              h(Destination, {
                key: choiceKey(item.value),
                item,
                current: item.value === props.modelValue,
                disabled: props.disabled,
                currentLabel: props.currentLabel,
                marker: selection.marker,
                onError: (error: unknown) => emit('error', error),
              }),
            ),
        )
      }
    },
  })
  return { MAppBar, MTabBar }
}
