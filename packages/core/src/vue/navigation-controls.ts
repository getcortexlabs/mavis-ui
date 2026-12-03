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
import { useAppBarCondense } from './wayfinding-motion.js'
import { shadowStyle } from '../theme/typography.js'

export function createNavigationControls(
  ui: {
    Box: Component
    Row: Component
    Column: Component
    Text: Component
    Button: Component
    Glass: Component
    useGlass: (
      material: () => import('../theme/types.js').ChromeMaterial | undefined,
    ) => () => boolean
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
      const glass = ui.useGlass(() => props.material)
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
      const web = platform === 'web'
      const condensing = () => props.motionScroll !== undefined || props.condensed !== undefined
      const lifted = Boolean(props.condensed) && !props.motionScroll
      const condense = useAppBarCondense({
        scroll: () => props.motionScroll,
        condensed: () => Boolean(props.condensed),
        distance: () => props.condenseDistance,
        subtitle: () => Boolean(props.subtitle),
      })
      const sources = new WeakMap<object, number>()
      let linked = 0
      const link = () => {
        const source = props.motionScroll
        if (!source) return 0
        if (!sources.has(source)) sources.set(source, ++linked)
        return sources.get(source)!
      }
      return () => {
        if (!props.title.trim()) throw new TypeError('App bars require a title.')
        if (!Number.isFinite(props.condenseDistance) || props.condenseDistance <= 0)
          throw new RangeError('condenseDistance must be a positive finite number.')
        const colors = theme.value.colors
        const motion = condensing()
        const content = () => [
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
            h(ui.Text, {
              key: `title:${link()}`,
              text: props.title,
              variant: 'heading',
              as: 'h1',
              ...(motion
                ? {
                    motionSurface: condense.title,
                    ...(web ? { class: 'm-app-bar-title' } : { originX: 0, originY: 0.5 }),
                  }
                : {}),
            }),
            props.subtitle
              ? h(ui.Text, {
                  key: `subtitle:${link()}`,
                  text: props.subtitle,
                  variant: 'caption',
                  tone: 'muted',
                  ...(motion ? { motionSurface: condense.subtitle } : {}),
                })
              : null,
          ]),
          slots.actions?.(),
        ]
        const identity = web ? { role: 'group', 'aria-label': props.title, class: 'm-app-bar' } : {}
        if (glass())
          return h(
            ui.Glass,
            mergeProps({ id: props.id, style: { flexShrink: 0 } }, attrs, identity),
            () => h(ui.Row, { padding: 'md', gap: 'md' }, content),
          )
        if (!motion)
          return h(
            ui.Row,
            mergeProps(
              {
                id: props.id,
                padding: 'md',
                gap: 'md',
                shrink: 0,
                backgroundColor: colors.surface,
              },
              attrs,
              identity,
            ),
            content,
          )
        // The lifted layer sits behind the content and only fades: the bar's own box never moves.
        const shadow = shadowStyle(theme.value.elevation.md, web ? 'web' : 'native')
        return h(
          ui.Box,
          mergeProps(
            { id: props.id, shrink: 0, backgroundColor: colors.surface },
            attrs,
            identity,
            web ? { class: 'm-app-bar-condensing' } : {},
          ),
          () => [
            h(ui.Box, {
              key: `elevation:${link()}`,
              motionSurface: condense.elevation,
              accessibilityHidden: true,
              backgroundColor: colors.surface,
              ...(web
                ? {
                    class: lifted ? 'm-app-bar-elevation m-app-bar-lifted' : 'm-app-bar-elevation',
                    style: { boxShadow: shadow, borderBottom: `1px solid ${colors.border}` },
                  }
                : {
                    isUserInteractionEnabled: false,
                    style: {
                      opacity: lifted ? 1 : 0,
                      boxShadow: shadow,
                      borderBottomWidth: 1,
                      borderColor: colors.border,
                    },
                  }),
            }),
            h(ui.Row, { padding: 'md', gap: 'md' }, content),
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
      const glass = ui.useGlass(() => props.material)
      const selection = useComponentSelection(() => props.modelValue)
      return () => {
        validateNavigation(props.items)
        if (!props.label.trim()) throw new TypeError('Tab bars require a navigation label.')
        const material = glass()
        const row = () =>
          h(
            ui.Row,
            mergeProps(
              {
                id: props.id,
                motionRegion: selection.region,
                gap: 'xs',
                padding: 'sm',
                shrink: 0,
                backgroundColor: material ? undefined : theme.value.colors.surface,
              },
              material ? {} : attrs,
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
        return material ? h(ui.Glass, attrs, row) : row()
      }
    },
  })
  return { MAppBar, MTabBar }
}
