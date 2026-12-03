import { observeScroll } from '../motion-scroll.js'
import {
  computed,
  defineComponent,
  h,
  inject,
  nextTick,
  ref,
  watch,
  type SlotsType,
  type VNode,
} from 'vue'
import {
  breadcrumbParts,
  choiceKey,
  resolveNavigation,
  resolveRadius,
  resolveSpace,
  validateNavigation,
  validateRail,
  type IconName,
  type MavisTheme,
  type NavigationItem,
} from '@getcortexlabs/mavis-core'
import {
  appBarProps,
  breadcrumbProps,
  navigationKey,
  navigationRailProps,
  tabBarProps,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { DesktopHost } from '../host.js'
import { navigate } from '../navigation.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs, shadowValue, typography, type DesktopTarget } from '../style.js'
import { useWindowTitle } from '../window.js'
import { MButton } from './actions.js'
import { useRoving } from './roving.js'
import { MIcon, MText } from './text.js'

/** The identity a component reads from attributes it does not declare as properties. */
export function ownAttrs(
  name: string,
  props: { id?: string; accessibilityLabel?: string; accessibilityHidden?: boolean },
  attrs: Record<string, unknown>,
) {
  const { id, accessibilityLabel, accessibilityHidden, ...rest } = attrs
  const host = hostAttrs(
    name,
    {
      id: props.id ?? (id as string | undefined),
      accessibilityLabel: props.accessibilityLabel ?? (accessibilityLabel as string | undefined),
      accessibilityHidden:
        props.accessibilityHidden ?? (accessibilityHidden as boolean | undefined),
    },
    rest,
  )
  // What the screen did not give leaves the component's own name and role in place.
  for (const key of Object.keys(host)) if (host[key] === undefined) delete host[key]
  return host
}

/** A count beside a destination. Its text is part of the destination's name, so it is hidden. */
function badge(theme: MavisTheme, target: DesktopTarget, text: string, primary: boolean) {
  return h(
    'view',
    {
      direction: 'row',
      justify: 'center',
      align: 'center',
      minWidth: 20,
      height: 20,
      paddingX: 6,
      radius: 10,
      shrink: 0,
      backgroundColor: primary ? theme.colors.primary : theme.colors.elevated,
      accessibilityHidden: true,
    },
    [
      h('text', {
        text,
        ...typography(theme, target, 'overline'),
        color: primary ? theme.colors.onPrimary : theme.colors.text,
        maxLines: 1,
        accessibilityHidden: true,
      }),
    ],
  )
}

/** The name of a destination: its label, its count and, when it is the current one, that too. */
const destinationName = (item: NavigationItem, current: boolean, currentLabel: string) =>
  `${item.label}${item.badge === undefined ? '' : ` ${item.badge}`}${current ? `. ${currentLabel}` : ''}`

/** Follows a destination through the application's navigation or its own callback. */
function useDestinations(host: DesktopHost, onError: (error: unknown) => void) {
  const navigation = inject(navigationKey, undefined)
  return async (item: NavigationItem) => {
    try {
      await navigate(
        host,
        resolveNavigation({ href: item.href, navigate: item.navigate }, navigation),
      )
    } catch (error) {
      onError(error)
    }
  }
}

export const MAppBar = defineComponent({
  name: 'MAppBar',
  inheritAttrs: false,
  props: appBarProps,
  emits: { back: () => true, error: (_error: unknown) => true },
  slots: Object as SlotsType<{ leading?: () => VNode[]; actions?: () => VNode[] }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const navigation = inject(navigationKey, undefined)
    useWindowTitle(() => props.title)
    const host = useDesktopHost()
    const offset = ref(0)
    watch(
      () => props.motionScroll,
      (source, _, cleanup) => {
        if (source)
          cleanup(
            observeScroll(host, source, (y) => {
              offset.value = y
            }),
          )
      },
      { immediate: true },
    )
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
      if (!Number.isFinite(props.condenseDistance) || props.condenseDistance <= 0)
        throw new RangeError('condenseDistance must be a positive finite number.')
      const { colors } = theme.value
      const condensed = props.motionScroll
        ? offset.value >= props.condenseDistance
        : Boolean(props.condensed)
      const space = (token: 'xs' | 'md') => resolveSpace(theme.value, token)
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          shrink: 0,
          backgroundColor: colors.surface,
          shadow: condensed ? shadowValue(theme.value.elevation.md) : undefined,
          role: 'group',
          label: props.title,
          ...ownAttrs('MAppBar', props, attrs),
        },
        [
          h(
            'view',
            {
              direction: 'row',
              align: 'center',
              gap: space('md'),
              paddingX: space('md'),
              paddingY: space('md'),
            },
            [
              props.back
                ? h(MButton, {
                    icon: 'arrow-left',
                    accessibilityLabel: props.backLabel,
                    variant: 'ghost',
                    shrink: 0,
                    onClick: back,
                  })
                : null,
              slots.leading?.(),
              h(
                'view',
                { direction: 'column', align: 'stretch', gap: space('xs'), width: 0, grow: 1 },
                [
                  h(MText, {
                    text: props.title,
                    as: 'h1',
                    variant: condensed ? 'body' : 'heading',
                    weight: condensed ? '600' : undefined,
                    // A condensed bar draws the title alone; the subtitle is still read with it.
                    accessibilityLabel:
                      condensed && props.subtitle ? `${props.title}. ${props.subtitle}` : undefined,
                  }),
                  props.subtitle && !condensed
                    ? h(MText, { text: props.subtitle, variant: 'caption', tone: 'muted' })
                    : null,
                ],
              ),
              slots.actions?.(),
            ],
          ),
          condensed
            ? h('view', { height: 1, backgroundColor: colors.border, accessibilityHidden: true })
            : null,
        ],
      )
    }
  },
})

const pill = { width: 64, height: 32 }

export const MTabBar = defineComponent({
  name: 'MTabBar',
  inheritAttrs: false,
  props: tabBarProps,
  emits: { error: (_error: unknown) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const go = useDestinations(host, (error) => emit('error', error))
    const current = () => (props.modelValue === null ? undefined : choiceKey(props.modelValue))
    const roving = useRoving(host, {
      items: () =>
        props.items.map((item) => ({ key: choiceKey(item.value), disabled: item.disabled })),
      current,
      disabled: () => props.disabled,
      axis: 'x',
    })
    return () => {
      validateNavigation(props.items)
      if (!props.label.trim()) throw new TypeError('Tab bars require a navigation label.')
      const { colors } = theme.value
      const target = host.backend.target
      const space = (token: 'xs' | 'sm') => resolveSpace(theme.value, token)
      return h(
        'view',
        {
          direction: 'row',
          align: 'stretch',
          gap: space('xs'),
          paddingX: space('sm'),
          paddingY: space('sm'),
          shrink: 0,
          backgroundColor: colors.surface,
          role: 'group',
          label: props.label,
          ...ownAttrs('MTabBar', props, attrs),
        },
        props.items.map((item) => {
          const key = choiceKey(item.value)
          const here = key === current()
          const disabled = props.disabled || item.disabled
          const tone = here ? colors.primary : colors.muted
          return h(
            'press',
            {
              key,
              ref: roving.bind(key),
              direction: 'column',
              align: 'center',
              gap: space('xs'),
              paddingY: 6,
              width: 0,
              grow: 1,
              radius: resolveRadius(theme.value, 'sm'),
              opacity: disabled ? 0.45 : 1,
              disabled: disabled || undefined,
              focusable: roving.stop.value === key ? undefined : false,
              focusColor: colors.primary,
              role: 'link',
              label: destinationName(item, here, props.currentLabel),
              onPress: () => {
                if (!disabled) void go(item)
              },
              onKey: (event: KeyEvent) => roving.onKey(key, event),
            },
            [
              h('view', { ...pill, layout: 'layers', accessibilityHidden: true }, [
                here
                  ? h('view', { key: 'marker', radius: 16, backgroundColor: colors.primarySoft })
                  : null,
                h('view', { key: 'icon', direction: 'row', justify: 'center', align: 'center' }, [
                  h(MIcon, { name: item.icon ?? 'circle', tone: here ? 'primary' : 'muted' }),
                ]),
                item.badge === undefined
                  ? null
                  : h('view', { key: 'badge', direction: 'row', justify: 'end', align: 'start' }, [
                      badge(theme.value, target, String(item.badge), true),
                    ]),
              ]),
              h('text', {
                text: item.label,
                ...typography(theme.value, target, 'caption', '600'),
                color: tone,
                textAlign: 'center',
                maxLines: 1,
                accessibilityHidden: true,
              }),
            ],
          )
        }),
      )
    }
  },
})

export const MNavigationRail = defineComponent({
  name: 'MNavigationRail',
  inheritAttrs: false,
  props: navigationRailProps,
  emits: { 'update:collapsed': (_collapsed: boolean) => true, error: (_error: unknown) => true },
  slots: Object as SlotsType<{
    header?: (scope: { collapsed: boolean }) => VNode[]
    footer?: (scope: { collapsed: boolean }) => VNode[]
  }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const go = useDestinations(host, (error) => emit('error', error))
    const current = () => (props.modelValue === null ? undefined : choiceKey(props.modelValue))
    const roving = useRoving(host, {
      items: () =>
        props.groups.flatMap((group) =>
          group.items.map((item) => ({ key: choiceKey(item.value), disabled: item.disabled })),
        ),
      current,
      disabled: () => props.disabled,
      axis: 'y',
    })
    function destination(item: NavigationItem) {
      const { colors } = theme.value
      const target = host.backend.target
      const key = choiceKey(item.value)
      const here = key === current()
      const disabled = props.disabled || item.disabled
      const icon = (name: IconName, size: number) =>
        h(MIcon, { name, size, tone: here ? 'primary' : 'text' })
      const count = item.badge === undefined ? '' : ` ${item.badge}`
      return h(
        'press',
        {
          key,
          ref: roving.bind(key),
          direction: 'row',
          justify: props.collapsed ? 'center' : 'start',
          align: 'center',
          gap: resolveSpace(theme.value, 'sm'),
          paddingX: resolveSpace(theme.value, 'sm'),
          minHeight: 40,
          radius: resolveRadius(theme.value, 'md'),
          backgroundColor: here ? colors.primarySoft : undefined,
          opacity: disabled ? 0.45 : 1,
          disabled: disabled || undefined,
          focusable: roving.stop.value === key ? undefined : false,
          focusColor: colors.primary,
          // A compact destination shows its icon; the pointer finds its name in a tooltip.
          tooltip: props.collapsed ? `${item.label}${count}` : undefined,
          role: 'link',
          label: destinationName(item, here, props.currentLabel),
          onPress: () => {
            if (!disabled) void go(item)
          },
          onKey: (event: KeyEvent) => roving.onKey(key, event),
        },
        props.collapsed
          ? [icon(item.icon ?? 'circle', 20)]
          : [
              item.icon
                ? icon(item.icon, 18)
                : h('view', {
                    width: 6,
                    height: 6,
                    radius: 3,
                    shrink: 0,
                    backgroundColor: here ? colors.primary : colors.border,
                    accessibilityHidden: true,
                  }),
              h('text', {
                text: item.label,
                ...typography(theme.value, target, 'body', here ? '600' : undefined),
                color: here ? colors.primary : colors.text,
                maxLines: 1,
                width: 0,
                grow: 1,
                accessibilityHidden: true,
              }),
              item.badge === undefined
                ? null
                : badge(theme.value, target, String(item.badge), here),
            ],
      )
    }
    return () => {
      validateRail(props.groups)
      if (!props.label.trim()) throw new TypeError('Navigation rail requires a label.')
      const { colors } = theme.value
      const target = host.backend.target
      const scope = { collapsed: props.collapsed }
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'lg'),
          paddingX: resolveSpace(theme.value, 'sm'),
          paddingY: resolveSpace(theme.value, 'sm'),
          width: props.collapsed ? 80 : 256,
          shrink: 0,
          radius: resolveRadius(theme.value, 'lg'),
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          role: 'group',
          label: props.label,
          ...ownAttrs('MNavigationRail', props, attrs),
        },
        [
          slots.header?.(scope),
          ...props.groups.map((group, index) =>
            h(
              'view',
              {
                key: group.key,
                direction: 'column',
                align: 'stretch',
                gap: resolveSpace(theme.value, 'xs'),
                role: 'group',
                label: group.label,
              },
              [
                props.collapsed
                  ? index === 0
                    ? null
                    : h('view', {
                        key: 'separator',
                        height: 1,
                        backgroundColor: colors.border,
                        accessibilityHidden: true,
                      })
                  : h('text', {
                      key: 'label',
                      text: group.label,
                      ...typography(theme.value, target, 'overline'),
                      color: colors.muted,
                      paddingX: resolveSpace(theme.value, 'sm'),
                      maxLines: 1,
                    }),
                ...group.items.map(destination),
              ],
            ),
          ),
          slots.footer?.(scope),
          props.collapsible
            ? h(MButton, {
                text: props.collapsed ? undefined : props.collapseLabel,
                icon: props.collapsed ? 'panel-left-open' : 'panel-left-close',
                accessibilityLabel: props.collapsed ? props.expandLabel : props.collapseLabel,
                variant: 'ghost',
                size: 'sm',
                disabled: props.disabled,
                onClick: () => emit('update:collapsed', !props.collapsed),
              })
            : null,
        ],
      )
    }
  },
})

export const MBreadcrumb = defineComponent({
  name: 'MBreadcrumb',
  inheritAttrs: false,
  props: breadcrumbProps,
  emits: { error: (_error: unknown) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const navigation = inject(navigationKey, undefined)
    const expanded = ref(false)
    const parts = computed(() => breadcrumbParts(props.items, props.maxItems))
    const links = new Map<string, NativeNode>()
    watch(
      () => props.items.map((item) => choiceKey(item.key)).join('\u0000'),
      () => {
        expanded.value = false
      },
    )
    async function expand() {
      expanded.value = true
      const first = parts.value.hidden[0]
      await nextTick()
      const node = first && links.get(choiceKey(first.key))
      if (node) host.backend.focus(node)
    }
    return () => {
      if (!props.label.trim()) throw new TypeError('Breadcrumb requires a label.')
      const { colors } = theme.value
      const target = host.backend.target
      const { before, hidden, after } = parts.value
      const entries = expanded.value || !hidden.length ? props.items : [...before, null, ...after]
      const last = props.items.at(-1)
      return h(
        'view',
        {
          direction: 'row',
          wrap: true,
          align: 'center',
          gap: resolveSpace(theme.value, 'xs'),
          role: 'group',
          label: props.label,
          ...ownAttrs('MBreadcrumb', props, attrs),
        },
        entries.map((item, index) => {
          const key = item === null ? 'expand' : choiceKey(item.key)
          const content =
            item === null
              ? h(MButton, {
                  icon: 'ellipsis',
                  accessibilityLabel: props.expandLabel,
                  variant: 'ghost',
                  size: 'sm',
                  onClick: expand,
                })
              : item === last
                ? h('view', { direction: 'column', align: 'stretch', gap: 2, shrink: 1 }, [
                    h('text', {
                      text: item.label,
                      ...typography(theme.value, target, 'body', '600'),
                      color: colors.text,
                    }),
                    h('view', {
                      height: 2,
                      radius: 1,
                      backgroundColor: colors.primary,
                      accessibilityHidden: true,
                    }),
                  ])
                : h(
                    'press',
                    {
                      ref: (node: unknown) => {
                        if (node) links.set(key, node as NativeNode)
                        else links.delete(key)
                      },
                      direction: 'row',
                      align: 'center',
                      shrink: 1,
                      focusColor: colors.primary,
                      role: 'link',
                      label: item.label,
                      onPress: async () => {
                        try {
                          await navigate(
                            host,
                            resolveNavigation(
                              { href: item.href, navigate: item.navigate },
                              navigation,
                            ),
                          )
                        } catch (error) {
                          emit('error', error)
                        }
                      },
                    },
                    [
                      h('text', {
                        text: item.label,
                        ...typography(theme.value, target, 'body'),
                        color: colors.primary,
                        underline: true,
                        shrink: 1,
                        accessibilityHidden: true,
                      }),
                    ],
                  )
          return h(
            'view',
            {
              key,
              direction: 'row',
              align: 'center',
              gap: resolveSpace(theme.value, 'xs'),
              shrink: 1,
            },
            [
              index > 0 ? h(MIcon, { name: 'chevron-right', size: 14, tone: 'muted' }) : null,
              content,
            ],
          )
        }),
      )
    }
  },
})
