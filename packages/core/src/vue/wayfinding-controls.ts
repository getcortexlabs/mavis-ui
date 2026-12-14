import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import {
  layoutKeys,
  useComponentLayoutWith,
  useRemovalLayout,
  useComponentMoment,
  useComponentState,
  useComponentSelection,
} from './component-motion.js'
import { useArrival } from './wayfinding-motion.js'
import type { NavigationItem } from '../collections.js'
import type { IconName } from '../icon.js'
import type { MotionSurface } from '../experimental.js'
import { componentMotion } from '../motion.js'
import {
  getCurrentInstance,
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  nextTick,
  onMounted,
  onScopeDispose,
  ref,
  watch,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { choiceKey } from '../choice.js'
import {
  breadcrumbParts,
  validateRail,
  validateTimeline,
  type TimelineItem,
} from '../wayfinding.js'
import { createMotionSurface, type MotionPlayback } from '../experimental.js'
import { breadcrumbProps, navigationRailProps, timelineProps } from './wayfinding-props.js'
import { useMavisTheme } from './theme.js'
import { momentMotion, momentStagger } from '../motion.js'
import { whenMotionAvailable, type MotionRegion } from '../experimental.js'

interface Primitives {
  railWidth(read: () => number): Record<string, unknown>
  reduced: MotionPreference
  focus(component: unknown): void
  Row: Component
  Column: Component
  Box: Component
  Text: Component
  Button: Component
  Link: Component
  Icon: Component
  Badge: Component
  Separator: Component
}
export function createWayfindingControls(ui: Primitives, platform: 'web' | 'native') {
  const web = platform === 'web'
  const Signal = defineComponent({
    props: { active: Boolean, color: String, size: { type: Number, default: 8 } },
    setup(props) {
      const { theme } = useMavisTheme()
      const motion = markRaw(createMotionSurface())
      const play = () => {
        if (motion.available)
          motion.animate(
            { scale: props.active ? [0.7, 1] : 1, opacity: props.active ? 1 : 0.45 },
            componentMotion(theme.value, 'feedback'),
          )
      }
      onScopeDispose(motion.use(play))
      watch(() => props.active, play)
      return () =>
        h(ui.Box, {
          width: props.size,
          height: props.size,
          radius: 'full',
          backgroundColor: props.color,
          motionSurface: motion,
          accessibilityHidden: true,
        })
    },
  })
  const Destination = defineComponent({
    name: 'MNavigationRailDestination',
    props: {
      item: { type: Object as PropType<NavigationItem>, required: true as const },
      current: Boolean,
      collapsed: Boolean,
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
        const { item, current, collapsed } = props
        const colors = theme.value.colors
        const badge = item.badge === undefined ? '' : ` ${item.badge}`
        const icon = (name: IconName, size: number) =>
          h(ui.Icon, {
            name,
            size,
            tone: current ? 'primary' : 'text',
            motionSurface: arrival.surface,
          })
        return h(ui.Box, { ...(web ? { class: 'm-navigation-rail-item' } : {}) }, () => [
          current
            ? h(ui.Box, {
                radius: 'md',
                backgroundColor: colors.primarySoft,
                motionSurface: props.marker,
                accessibilityHidden: true,
                ...(web
                  ? { class: 'm-navigation-rail-marker' }
                  : { isUserInteractionEnabled: false }),
              })
            : null,
          h(
            ui.Button,
            {
              text: collapsed ? undefined : item.label,
              href: item.href,
              navigate: item.navigate,
              disabled: props.disabled || item.disabled,
              variant: 'ghost',
              accessibilityLabel: `${item.label}${badge}${current && !web ? `. ${props.currentLabel}` : ''}`,
              ...(web
                ? {
                    'aria-current': current ? 'page' : undefined,
                    title: collapsed ? `${item.label}${badge}` : undefined,
                    style: { justifyContent: collapsed ? 'center' : 'flex-start', minWidth: 0 },
                  }
                : {}),
              onError: (error: unknown) => emit('error', error),
            },
            {
              leading: collapsed
                ? () => icon(item.icon ?? 'circle', 20)
                : () =>
                    h(ui.Row, { gap: 'sm' }, () => [
                      h(ui.Box, {
                        width: 6,
                        height: 6,
                        radius: 'full',
                        accessibilityHidden: true,
                        backgroundColor: current ? colors.primary : colors.border,
                        ...(item.icon ? {} : { motionSurface: arrival.surface }),
                      }),
                      item.icon ? icon(item.icon, 18) : null,
                    ]),
              trailing:
                !collapsed && item.badge !== undefined
                  ? () => [
                      web ? ' ' : null,
                      h(ui.Badge, {
                        text: String(item.badge),
                        tone: current ? 'primary' : 'neutral',
                        accessibilityHidden: true,
                      }),
                    ]
                  : undefined,
            },
          ),
        ])
      }
    },
  })
  const GroupLabel = defineComponent({
    name: 'MNavigationRailGroupLabel',
    props: { text: { type: String, required: true as const }, arrive: Boolean, index: Number },
    setup(props) {
      const reduced = useReducedMotion(ui.reduced)
      const arrival = useArrival({
        animated: props.arrive,
        index: props.index,
        reduced,
      })
      return () =>
        h(ui.Box, { motionSurface: arrival.surface }, () =>
          h(ui.Text, { text: props.text, variant: 'overline', tone: 'muted', paddingX: 'sm' }),
        )
    },
  })
  const MNavigationRail = defineComponent({
    name: 'MNavigationRail',
    inheritAttrs: false,
    props: navigationRailProps,
    emits: { 'update:collapsed': (_collapsed: boolean) => true, error: (_error: unknown) => true },
    setup(props, { attrs, slots, emit }) {
      const { theme } = useMavisTheme()
      const selection = useComponentSelection(() => props.modelValue)
      const width = ui.railWidth(() => (props.collapsed ? 80 : 256))
      const expanded = ref(0)
      watch(
        () => props.collapsed,
        (collapsed) => {
          if (!collapsed) expanded.value++
        },
        { flush: 'pre' },
      )
      return () => {
        validateRail(props.groups)
        if (!props.label.trim()) throw new TypeError('Navigation rail requires a label.')
        return h(
          ui.Column,
          mergeProps(
            {
              id: props.id,
              gap: 'lg',
              padding: 'sm',
              radius: 'lg',
              ...width,
              motionRegion: selection.region,
              backgroundColor: theme.value.colors.surface,
            },
            attrs,
            web
              ? {
                  class: 'm-navigation-rail',
                  role: 'navigation',
                  'aria-label': props.label,
                  style: { maxWidth: '100%', border: `1px solid ${theme.value.colors.border}` },
                }
              : {
                  accessibilityLabel: props.label,
                  borderWidth: 1,
                  borderColor: theme.value.colors.border,
                },
          ),
          () => [
            slots.header?.({ collapsed: props.collapsed }),
            ...props.groups.map((group, groupIndex) =>
              h(
                ui.Column,
                {
                  key: group.key,
                  gap: 'xs',
                  ...(web ? { role: 'group', 'aria-label': group.label } : {}),
                },
                () => [
                  props.collapsed
                    ? h(ui.Separator, { accessibilityHidden: true })
                    : h(GroupLabel, {
                        text: group.label,
                        arrive: expanded.value > 0,
                        index: groupIndex,
                      }),
                  ...group.items.map((item) =>
                    h(Destination, {
                      key: choiceKey(item.value),
                      item,
                      current: item.value === props.modelValue,
                      collapsed: props.collapsed,
                      disabled: props.disabled,
                      currentLabel: props.currentLabel,
                      marker: selection.marker,
                      onError: (error: unknown) => emit('error', error),
                    }),
                  ),
                ],
              ),
            ),
            slots.footer?.({ collapsed: props.collapsed }),
            props.collapsible
              ? h(ui.Button, {
                  text: props.collapsed ? undefined : props.collapseLabel,
                  icon: props.collapsed ? 'panel-left-open' : 'panel-left-close',
                  accessibilityLabel: props.collapsed ? props.expandLabel : props.collapseLabel,
                  variant: 'ghost',
                  disabled: props.disabled,
                  ...(web ? { 'aria-expanded': !props.collapsed } : {}),
                  onClick: () => emit('update:collapsed', !props.collapsed),
                })
              : null,
          ],
        )
      }
    },
  })
  const Crumb = defineComponent({
    name: 'MBreadcrumbCrumb',
    props: { arrive: Boolean, index: Number, separator: Boolean },
    setup(props, { slots }) {
      const reduced = useReducedMotion(ui.reduced)
      const arrival = useArrival({
        animated: props.arrive,
        index: props.index,
        reduced,
      })
      return () => {
        const content = () => [
          props.separator
            ? h(ui.Icon, {
                name: 'chevron-right',
                size: 14,
                tone: 'muted',
                accessibilityHidden: true,
              })
            : null,
          slots.default?.(),
        ]
        // A native Box without a width fills its row and would stack the crumbs; native keeps
        // the shared layout motion without a per-crumb arrival.
        if (!web) return h(ui.Row, { gap: 'xs', align: 'center', shrink: 1 }, content)
        return h(
          ui.Box,
          {
            motionSurface: arrival.surface,
            shrink: 1,
            // A crumb that takes focus while it arrives settles at once, so the ring never travels.
            class: 'm-breadcrumb-crumb',
            onFocusin: arrival.settle,
          },
          () => h(ui.Row, { gap: 'xs', align: 'center' }, content),
        )
      }
    },
  })
  const CurrentCrumb = defineComponent({
    name: 'MBreadcrumbCurrent',
    props: { text: { type: String, required: true as const }, arrive: Boolean },
    setup(props) {
      const reduced = useReducedMotion(ui.reduced)
      const { theme } = useMavisTheme()
      const accent = markRaw(createMotionSurface())
      let playback: MotionPlayback | undefined
      onScopeDispose(
        accent.use((owner) => {
          if (props.arrive && !reduced())
            playback = owner.animate(
              { scaleX: [0, 1], opacity: [0, 1] },
              { ...componentMotion(theme.value, 'selection'), delay: 90 },
            )
          else owner.set({ scaleX: 1, opacity: 1 })
          return () => playback?.stop()
        }),
      )
      return () =>
        // The accent hangs just below the text, so the current page keeps the links' baseline.
        // A native Box without a width fills its row, so native underlines the label itself.
        !web
          ? h(ui.Text, {
              text: props.text,
              weight: '600',
              shrink: 1,
              style: {
                borderBottomWidth: 2,
                borderBottomColor: theme.value.colors.primary,
                paddingBottom: 2,
              },
            })
          : h(ui.Box, { shrink: 1 }, () => [
              h(ui.Text, {
                text: props.text,
                weight: '600',
                shrink: 1,
                ...(web ? { 'aria-current': 'page' } : {}),
              }),
              h(ui.Box, {
                height: 2,
                radius: 'full',
                backgroundColor: theme.value.colors.primary,
                motionSurface: accent,
                accessibilityHidden: true,
                ...(web
                  ? { class: 'm-breadcrumb-accent' }
                  : {
                      isUserInteractionEnabled: false,
                      style: { verticalAlignment: 'bottom', marginBottom: -4 },
                    }),
              }),
            ])
    },
  })
  const MBreadcrumb = defineComponent({
    name: 'MBreadcrumb',
    inheritAttrs: false,
    props: breadcrumbProps,
    emits: { error: (_error: unknown) => true },
    setup(props, { attrs, emit }) {
      const expanded = ref(false)
      const parts = computed(() => breadcrumbParts(props.items, props.maxItems))
      const entries = computed(() => {
        return expanded.value || !parts.value.hidden.length
          ? props.items
          : [...parts.value.before, null, ...parts.value.after]
      })
      const layout = useComponentLayoutWith(() => entries.value.map((item) => item?.key ?? null), {
        exit: { opacity: 0, scale: 0.9 },
      })
      const links = new Map<string, unknown>()
      let shown: Set<string> | undefined
      let ready = false
      onMounted(() => {
        ready = true
      })
      watch(
        layoutKeys(() => props.items.map((item) => item.key)),
        () => {
          expanded.value = false
        },
      )
      return () => {
        if (!props.label.trim()) throw new TypeError('Breadcrumb requires a label.')
        const keys = entries.value.map((item) => (item === null ? 'expand' : choiceKey(item.key)))
        const previous = shown
        shown = new Set(keys)
        let arriving = 0
        const order = new Map<string, number>()
        if (ready && previous)
          for (const key of keys) if (!previous.has(key)) order.set(key, arriving++)
        const last = props.items[props.items.length - 1]
        return h(
          ui.Row,
          mergeProps(
            { id: props.id, gap: 'xs', wrap: true, motionRegion: layout },
            attrs,
            web
              ? { class: 'm-breadcrumb', role: 'navigation', 'aria-label': props.label }
              : { accessibilityLabel: props.label },
          ),
          () =>
            entries.value.map((item, index) =>
              h(
                Crumb,
                {
                  key: keys[index],
                  separator: index > 0,
                  arrive: order.has(keys[index]!),
                  index: order.get(keys[index]!),
                },
                () =>
                  item === null
                    ? h(ui.Button, {
                        icon: 'ellipsis',
                        accessibilityLabel: props.expandLabel,
                        variant: 'ghost',
                        size: 'sm',
                        onClick: () => {
                          expanded.value = true
                          const first = parts.value.hidden[0]
                          if (first) void nextTick(() => ui.focus(links.get(choiceKey(first.key))))
                        },
                      })
                    : item === last
                      ? h(CurrentCrumb, {
                          key: `current:${choiceKey(item.key)}`,
                          text: item.label,
                          arrive: ready,
                        })
                      : h(ui.Link, {
                          ref: (value: unknown) => {
                            if (value) links.set(choiceKey(item.key), value)
                            else links.delete(choiceKey(item.key))
                          },
                          text: item.label,
                          href: item.href,
                          navigate: item.navigate,
                          shrink: 1,
                          onError: (error: unknown) => emit('error', error),
                        }),
              ),
            ),
        )
      }
    },
  })
  const Entry = defineComponent({
    props: {
      item: { type: Object as PropType<TimelineItem>, required: true },
      last: Boolean,
      statusText: String,
      region: { type: Object as PropType<MotionRegion>, required: true },
      index: { type: Number, default: 0 },
    },
    setup(props, { slots }) {
      const reduced = useReducedMotion(ui.reduced)
      const { theme } = useMavisTheme()
      const status = computed(() => props.item.status ?? 'complete')
      const animated = () => !reduced()
      const color = computed(() =>
        status.value === 'error'
          ? theme.value.colors.danger
          : status.value === 'upcoming'
            ? theme.value.colors.muted
            : theme.value.colors.primary,
      )
      const delay = () => momentStagger(theme.value, props.index, 4)
      const connectorPose = () => ({
        scaleY: status.value === 'upcoming' ? 0.15 : 1,
        opacity: status.value === 'upcoming' ? 0.3 : 1,
      })
      // The line toward the next entry draws down from this one the first time it is shown.
      const connector = markRaw(createMotionSurface())
      let drawn = false
      let drawing: MotionPlayback | undefined
      onScopeDispose(
        connector.use((owner) => {
          if (drawn || !animated()) owner.set(connectorPose())
          else {
            owner.set({ scaleY: 0, opacity: connectorPose().opacity })
            drawing = owner.animate(connectorPose(), {
              ...componentMotion(theme.value, 'data'),
              delay: delay() + theme.value.motion.enterDuration,
            })
          }
          drawn = true
          return () => drawing?.stop()
        }),
      )
      watch(
        connectorPose,
        (pose) => {
          if (connector.available)
            drawing = connector.animate(pose, componentMotion(theme.value, 'layout'))
        },
        { deep: true, flush: 'post' },
      )
      const statusMotion = useComponentState(() => ({
        scale: status.value === 'current' ? 1.08 : 1,
      }))
      const ring = markRaw(createMotionSurface())
      let ripple: MotionPlayback | undefined
      onScopeDispose(
        ring.use((owner) => {
          owner.set({ opacity: 0, scale: 1 })
          return () => ripple?.stop()
        }),
      )
      watch(
        status,
        (value, previous) => {
          if (value !== 'current' || previous === 'current') return
          void nextTick(() => {
            if (!ring.available || !animated()) return
            const { keyframes, transition } = momentMotion(theme.value, 'ripple')
            ripple = ring.animate(keyframes, transition)
          })
        },
        { flush: 'post' },
      )
      // Each entry arrives once, as it scrolls into view, a little after the one above it.
      const motion = markRaw(createMotionSurface())
      // Server-rendered entries are already on screen; hiding them to replay would flicker.
      let arrived = Boolean(getCurrentInstance()?.vnode.el)
      onScopeDispose(
        whenMotionAvailable([props.region, motion], () => {
          if (arrived || !animated()) return
          const motionTheme = theme.value.motion
          const from = { opacity: 0, y: motionTheme.enterOffset * 2, scale: 0.97 }
          // Waiting below the fold in its starting pose, so it never blinks out as it enters.
          motion.set(from)
          const entrance = props.region.viewportEnter([motion], {
            frames: { opacity: [0, 1], y: [from.y, 0], scale: [0.97, 1] },
            transition: {
              type: 'spring',
              duration: motionTheme.enterDuration * 2.6,
              bounce: motionTheme.releaseBounce * 0.5,
              delay: delay(),
            },
            threshold: 0.1,
            once: true,
          })
          return () => {
            if (entrance.completed) arrived = true
            entrance.dispose()
            if (motion.available) motion.set({ opacity: 1, y: 0, scale: 1 })
          }
        }),
      )
      return () =>
        h(
          ui.Box,
          {
            motionSurface: motion,
            ...(web ? { role: 'listitem', class: 'm-timeline-entry' } : {}),
          },
          () =>
            h(ui.Row, { gap: 'md', align: 'stretch' }, () => [
              h(
                ui.Column,
                { width: 32, align: 'center', gap: 'xs', shrink: 0, accessibilityHidden: true },
                () => [
                  h(
                    ui.Box,
                    {
                      width: 32,
                      height: 32,
                      motionSurface: statusMotion,
                      radius: 'full',
                      backgroundColor:
                        status.value === 'upcoming'
                          ? theme.value.colors.surface
                          : theme.value.colors.primarySoft,
                    },
                    () => [
                      h(ui.Box, {
                        width: 32,
                        height: 32,
                        radius: 'full',
                        motionSurface: ring,
                        backgroundColor: color.value,
                        accessibilityHidden: true,
                        ...(web ? { class: 'm-timeline-ring' } : { opacity: 0 }),
                      }),
                      h(ui.Row, { justify: 'center', height: 32 }, () =>
                        h(ui.Icon, {
                          name:
                            props.item.icon ??
                            (status.value === 'complete'
                              ? 'check'
                              : status.value === 'error'
                                ? 'circle-alert'
                                : 'circle-dot'),
                          size: 16,
                          tone:
                            status.value === 'error'
                              ? 'danger'
                              : status.value === 'upcoming'
                                ? 'muted'
                                : 'primary',
                        }),
                      ),
                    ],
                  ),
                  // The last entry keeps the line's room, so becoming a middle entry never grows it.
                  props.last
                    ? h(ui.Box, { key: 'end', width: 2, grow: 1, height: 24 })
                    : h(ui.Box, {
                        key: 'line',
                        width: 2,
                        grow: 1,
                        motionSurface: connector,
                        backgroundColor: theme.value.colors.border,
                        height: 24,
                        ...(web
                          ? { class: 'm-timeline-connector', style: { transformOrigin: '50% 0' } }
                          : { originY: 0 }),
                      }),
                ],
              ),
              h(
                ui.Column,
                { grow: 1, shrink: 1, ...(web ? {} : { width: 0 }), gap: 'sm', paddingY: 'xs' },
                () => [
                  h(
                    ui.Row,
                    {
                      gap: 'sm',
                      wrap: web,
                      ...(web ? {} : { align: 'start' }),
                      justify: 'between',
                    },
                    () => [
                      web
                        ? h(ui.Text, { text: props.item.title, weight: '600', shrink: 1 })
                        : h(ui.Box, { width: 0, grow: 1 }, () =>
                            h(ui.Text, { text: props.item.title, weight: '600' }),
                          ),
                      props.item.time
                        ? h(ui.Text, {
                            text: props.item.time,
                            variant: 'caption',
                            tone: 'muted',
                            shrink: 0,
                          })
                        : null,
                    ],
                  ),
                  h(ui.Row, { gap: 'xs' }, () => [
                    h(Signal, { color: color.value, active: status.value === 'current', size: 6 }),
                    h(ui.Text, {
                      text: props.statusText,
                      variant: 'caption',
                      tone: status.value === 'error' ? 'danger' : 'muted',
                    }),
                  ]),
                  props.item.description
                    ? h(ui.Text, { text: props.item.description, tone: 'muted' })
                    : null,
                  slots.default?.(),
                  h(ui.Box, { height: 16, accessibilityHidden: true }),
                ],
              ),
            ]),
        )
    },
  })
  const MTimeline = defineComponent({
    name: 'MTimeline',
    inheritAttrs: false,
    props: timelineProps,
    setup(props, { attrs, slots }) {
      // Entries arrive on their own as they come into view; layout only moves those that stay,
      // and only when entries are added, removed or reordered. A removed entry fades out.
      const layout = useRemovalLayout(
        () => (props.items.length ? props.items.map((item) => item.key) : [':empty']),
        { focus: true },
      )
      return () => {
        validateTimeline(props.items)
        if (!props.label.trim()) throw new TypeError('Timeline requires a label.')
        return h(
          ui.Column,
          mergeProps(
            {
              id: props.id,
              gap: 'none',
              motionRegion: layout,
              ...(!props.items.length
                ? {}
                : web
                  ? { style: { marginBottom: '-16px' } }
                  : { marginBottom: -16 }),
            },
            attrs,
            web
              ? { class: 'm-timeline', role: 'list', 'aria-label': props.label }
              : { accessibilityLabel: props.label },
          ),
          () =>
            props.items.length
              ? props.items.map((item, index) =>
                  h(
                    Entry,
                    {
                      key: choiceKey(item.key),
                      item,
                      last: index === props.items.length - 1,
                      statusText: props.statusLabels[item.status ?? 'complete'],
                      region: layout,
                      index,
                    },
                    () => slots.default?.({ item, index }),
                  ),
                )
              : h(ui.Text, { text: props.emptyLabel, tone: 'muted' }),
        )
      }
    },
  })
  return { MNavigationRail, MBreadcrumb, MTimeline }
}
