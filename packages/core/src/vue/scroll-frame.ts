import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import {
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
import {
  createMotionRegion,
  createMotionScrollSource,
  createMotionSurface,
  whenMotionAvailable,
  type MotionHeader,
  type MotionRefreshContext,
} from '../experimental.js'
import { collapsibleHeaderProps, refreshControlProps } from './screen-component-props.js'
import type { RefreshState } from '../screen-components.js'
import type { IconName } from '../icon.js'
import { useMavisTheme } from './theme.js'
import { useCachedActivity } from './cached-activity.js'
import { createComponentRegion, useComponentMoment } from './component-motion.js'
import { createMotionCell } from './collection-motion.js'

export const scrollFrameHostProps = {
  source: {
    type: Object as PropType<ReturnType<typeof createMotionScrollSource>>,
    required: true as const,
  },
  region: {
    type: Object as PropType<ReturnType<typeof createMotionRegion>>,
    required: true as const,
  },
  height: { type: Number, required: true as const },
  label: { type: String, required: true as const },
}
type UI = {
  Frame: Component
  Box: Component
  Clip?: Component
  Row: Component
  Column: Component
  Text: Component
  Image: Component
  Button: Component
  Icon: Component
  /** Renderer loader ring; omitted where the renderer has none. */
  Loader?: Component
  /** The renderer's reduced-motion reading; rows skip their arrival under it. */
  reduced?: MotionPreference
}
type RefreshMark = { name: IconName; tone: 'muted' | 'success' | 'danger' | 'primary' }
const refreshMarks: Record<RefreshState, RefreshMark> = {
  idle: { name: 'arrow-down', tone: 'muted' },
  refreshing: { name: 'loader-circle', tone: 'primary' },
  success: { name: 'circle-check', tone: 'success' },
  error: { name: 'circle-alert', tone: 'danger' },
}

export function createScrollComponents(ui: UI, platform: 'web' | 'native') {
  const RowCell = createMotionCell(ui)
  const StatusMark = defineComponent({
    name: 'MavisRefreshMark',
    props: { state: { type: String as PropType<RefreshState>, required: true as const } },
    setup(props) {
      const { theme } = useMavisTheme()
      const mark = useComponentMoment(
        () => props.state,
        (state, previous) =>
          previous === undefined || state === previous
            ? false
            : state === 'success'
              ? 'pop'
              : state === 'error'
                ? 'shake'
                : 'arrive',
      )
      return () => {
        const { name, tone } = refreshMarks[props.state]
        const size = 16
        return h(
          ui.Box,
          {
            motionSurface: mark.surface,
            width: size,
            height: size,
            accessibilityHidden: true,
            ...(platform === 'web'
              ? { 'aria-hidden': 'true', 'data-refresh-mark': props.state }
              : {}),
          },
          {
            default: () =>
              props.state === 'refreshing' && ui.Loader
                ? h(ui.Loader, {
                    kind: 'ring',
                    width: size,
                    height: size,
                    size,
                    color: theme.value.colors.primary,
                    radius: 'none',
                  })
                : h(ui.Icon, { name, size, tone }),
          },
        )
      }
    },
  })
  const TopAction = defineComponent({
    name: 'MavisScrollTopAction',
    props: {
      source: {
        type: Object as PropType<ReturnType<typeof createMotionScrollSource>>,
        required: true as const,
      },
      distance: { type: Number, required: true as const },
    },
    setup(props, { slots }) {
      const surface = markRaw(createMotionSurface())
      let release: (() => void) | undefined
      watch(
        () => props.distance,
        (distance) => {
          release?.()
          // Opacity only: the button may hold focus while the page scrolls under it.
          release = whenMotionAvailable([props.source, surface], () => {
            const link = surface.scrollLinked(
              props.source,
              { opacity: [0.5, 1] },
              { range: [0, Math.max(1, distance)] },
            )
            return () => link.dispose()
          })
        },
        { immediate: true },
      )
      onScopeDispose(() => release?.())
      return () => h(ui.Box, { motionSurface: surface }, slots)
    },
  })
  const ScrollFrame = defineComponent({
    name: 'MScrollFrame',
    inheritAttrs: false,
    props: {
      ...collapsibleHeaderProps,
      ...refreshControlProps,
      title: String,
      label: String,
      refresh: refreshControlProps.refresh.type,
      refreshMode: Boolean,
    },
    emits: {
      back: () => true,
      stateChange: (_state: RefreshState) => true,
      error: (_error: unknown) => true,
    },
    setup(props, { slots, attrs, emit, expose }) {
      const reduced = useReducedMotion(ui.reduced)
      const { theme } = useMavisTheme()
      const active = useCachedActivity()
      const region = createComponentRegion(),
        source = markRaw(createMotionScrollSource())
      const make = () => markRaw(createMotionSurface())
      const targets = new Map<string, ReturnType<typeof make>>()
      const rows = computed(() => {
        const keys = new Set(props.itemKeys)
        if (
          keys.size !== props.itemKeys.length ||
          keys.size > 1000 ||
          props.itemKeys.some((key) => typeof key !== 'string' || !key)
        )
          throw new TypeError('Scroll rows require up to 1000 unique nonempty string keys.')
        for (const key of targets.keys()) if (!keys.has(key)) targets.delete(key)
        return props.itemKeys.map((key) => {
          const target = targets.get(key) ?? make()
          targets.set(key, target)
          return { key, target }
        })
      })
      const header = make(),
        artwork = make(),
        title = make(),
        toolbar = make(),
        toolbarTitle = make(),
        section = make()
      const state = ref<RefreshState>('idle'),
        ready = ref(false)
      // Not reactive: a re-render right after mount would race the header binding.
      let settled = false
      onMounted(() => {
        settled = true
      })
      const seen = new Set<string>()
      let control: MotionHeader | undefined,
        request: AbortController | undefined,
        revision = 0
      const setState = (value: RefreshState) => {
        if (state.value !== value) {
          state.value = value
          emit('stateChange', value)
        }
      }
      const cancel = () => {
        revision++
        request?.abort()
        request = undefined
        control?.cancelRefresh()
        if (state.value === 'refreshing') setState('idle')
      }
      const refresh = async (context: MotionRefreshContext) => {
        if (!props.refresh || props.disabled || !active.value) return
        const current = ++revision,
          abort = new AbortController()
        request?.abort()
        request = abort
        setState('refreshing')
        try {
          await props.refresh({
            signal: abort.signal,
            get cancelled() {
              return abort.signal.aborted || context.cancelled || current !== revision
            },
            commit: async (change) => {
              if (abort.signal.aborted || current !== revision) return false
              return context.commit(async () => {
                if (!abort.signal.aborted && current === revision) {
                  await change()
                  await nextTick()
                }
              })
            },
          })
          if (current === revision && !context.cancelled && !abort.signal.aborted)
            setState('success')
        } catch (error) {
          if (current === revision && !context.cancelled && !abort.signal.aborted) {
            setState('error')
            emit('error', error)
            throw error
          }
        } finally {
          if (request === abort) request = undefined
        }
      }
      const expanded = () => (props.refreshMode ? 104 : props.expandedHeight)
      const minimum = () => (props.refreshMode ? 56 : props.collapsedHeight)
      let release: (() => void) | undefined
      function bind() {
        release?.()
        release = undefined
        if (!active.value) return
        release = whenMotionAvailable(
          [region, source, header, artwork, title, toolbar, toolbarTitle, section],
          () => {
            const owned = region.scrollHeader(source, {
              header,
              artwork,
              title,
              toolbar,
              toolbarTitle,
              section,
              expanded: expanded(),
              minimum: minimum(),
              parallax: props.refreshMode ? 0 : (expanded() - minimum()) * props.parallax,
              items: () => rows.value.filter((row) => row.target.available),
              onRefresh: props.refresh ? refresh : undefined,
              onRefreshError: () => {},
              refreshThreshold: props.threshold,
              refreshIndicator: !props.refreshMode,
              refreshAnnouncements: {
                get started() {
                  return props.refreshingLabel
                },
                get succeeded() {
                  return props.successLabel
                },
                get failed() {
                  return props.errorLabel
                },
              },
            })
            control = owned
            ready.value = true
            if (props.disabled) owned.pause()
            return () => {
              cancel()
              owned.dispose()
              if (control === owned) control = undefined
              ready.value = false
            }
          },
        )
      }
      watch(
        () => [
          active.value,
          props.expandedHeight,
          props.collapsedHeight,
          props.sectionHeight,
          props.height,
          props.parallax,
          props.refresh,
          props.threshold,
          props.sourceKey,
        ],
        bind,
        { immediate: true, flush: 'post' },
      )
      watch(
        () => props.sourceKey,
        () => {
          // End the previous feed's anchor transaction while its native views
          // are still attached. The post-render watcher binds the next feed.
          control?.scrollToTop(false)
          release?.()
          release = undefined
          setState('idle')
        },
        { flush: 'sync' },
      )
      const preserveAnchor = async (change: () => void | Promise<void>) => {
        const update = async () => {
          await change()
          await nextTick()
        }
        if (control?.ready && rows.value.length) await control.preserveAnchor(update)
        else await update()
      }
      watch(
        () => props.disabled,
        (disabled) => {
          if (disabled) {
            cancel()
            control?.pause()
          } else control?.play()
        },
      )
      onScopeDispose(() => {
        release?.()
        cancel()
      })
      expose({
        preserveAnchor,
        refresh: () => control?.refresh() ?? Promise.resolve(false),
        cancel,
        scrollToTop: (animated = true) => control?.scrollToTop(animated),
      })
      return () => {
        if (
          !Number.isFinite(props.height) ||
          props.height <= 0 ||
          !(expanded() > minimum() && minimum() > 0) ||
          !Number.isFinite(expanded()) ||
          !Number.isFinite(minimum()) ||
          props.sectionHeight < 0 ||
          !Number.isFinite(props.sectionHeight) ||
          props.parallax < 0 ||
          props.parallax > 1
        )
          throw new RangeError(
            'Scroll components require finite height, expandedHeight > collapsedHeight > 0, nonnegative sectionHeight and parallax between 0 and 1.',
          )
        const label = props.title ?? props.label ?? ''
        const overlay =
          platform === 'web'
            ? { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'none' }
            : { verticalAlignment: 'top' }
        const pointer = platform === 'web' ? { pointerEvents: 'auto' } : {}
        const status =
          state.value === 'refreshing'
            ? props.refreshingLabel
            : state.value === 'error'
              ? props.errorLabel
              : state.value === 'success'
                ? props.successLabel
                : props.refreshLabel
        const refreshButton = () =>
          props.refresh
            ? h(ui.Button, {
                text:
                  state.value === 'refreshing'
                    ? props.cancelLabel
                    : state.value === 'error'
                      ? props.retryLabel
                      : props.refreshLabel,
                icon: state.value === 'refreshing' ? 'x' : 'refresh-cw',
                variant: 'ghost',
                size: 'sm',
                disabled: props.disabled || !ready.value,
                style: pointer,
                onClick: () => (state.value === 'refreshing' ? cancel() : control?.refresh()),
              })
            : null
        return h(
          ui.Frame,
          mergeProps(attrs, {
            id: props.id,
            region,
            source,
            height: props.height,
            label,
          }),
          {
            default: () => {
              const arrives = settled && !reduced()
              let order = 0
              const present = new Set<string>()
              const cells = rows.value.map(({ key, target }, index) => {
                present.add(key)
                const fresh = !seen.has(key)
                seen.add(key)
                return h(
                  ui.Box,
                  { key, motionSurface: target },
                  {
                    default: () =>
                      h(
                        RowCell,
                        {
                          appear: fresh && arrives ? 'arrive' : false,
                          index: fresh && arrives ? order++ : 0,
                          ...(platform === 'web' ? { 'data-scroll-row': key } : {}),
                        },
                        { default: () => slots.item?.({ itemKey: key, index }) },
                      ),
                  },
                )
              })
              for (const key of [...seen]) if (!present.has(key)) seen.delete(key)
              return [
                !ready.value
                  ? h(ui.Box, {
                      height: expanded() + (props.refreshMode ? 36 : props.sectionHeight),
                      accessibilityHidden: true,
                    })
                  : null,
                slots.default?.({ state: state.value, refresh: () => control?.refresh(), cancel }),
                ...cells,
              ]
            },
            overlay: () => [
              h(
                ui.Box,
                {
                  motionSurface: header,
                  height: expanded(),
                  style: platform === 'web' ? { ...overlay, overflow: 'hidden' } : overlay,
                },
                {
                  default: () => {
                    const layers = [
                      h(
                        ui.Box,
                        {
                          motionSurface: artwork,
                          height: expanded(),
                          backgroundColor: theme.value.colors.surface,
                        },
                        {
                          default: () =>
                            props.image
                              ? h(ui.Image, {
                                  src: props.image,
                                  alt: '',
                                  decorative: true,
                                  height: expanded(),
                                  fit: 'cover',
                                })
                              : slots.artwork?.(),
                        },
                      ),
                      h(
                        ui.Column,
                        {
                          padding: 'lg',
                          justify: 'end',
                          gap: 'xs',
                          // Artwork has a transform and therefore its own stacking context.
                          // Keep the whole text group above it, including the static subtitle.
                          ...(platform === 'web'
                            ? { style: { position: 'relative', zIndex: 1 } }
                            : {}),
                          ...(props.image ? { backgroundColor: '#00000080' } : {}),
                        },
                        {
                          default: () => [
                            h(ui.Text, {
                              motionSurface: title,
                              text: label,
                              variant: props.refreshMode ? 'heading' : 'title',
                              ...(props.image ? { style: { color: '#ffffff' } } : {}),
                            }),
                            props.subtitle
                              ? h(ui.Text, {
                                  text: props.subtitle,
                                  tone: props.image ? undefined : 'muted',
                                  ...(props.image ? { style: { color: '#ffffff' } } : {}),
                                })
                              : null,
                          ],
                        },
                      ),
                    ]
                    // Jolt owns the moving header and clears its iOS clipping. Keep
                    // the component's artwork bounds on a separate retained layer.
                    return platform === 'native'
                      ? h(
                          ui.Clip ?? ui.Box,
                          { height: expanded(), clipToBounds: true },
                          { default: () => layers },
                        )
                      : layers
                  },
                },
              ),
              h(
                ui.Box,
                {
                  motionSurface: toolbar,
                  height: minimum(),
                  backgroundColor: theme.value.colors.surface,
                  style: overlay,
                },
                {
                  default: () =>
                    h(
                      ui.Row,
                      { align: 'center', justify: 'between', gap: 'sm', paddingX: 'sm' },
                      {
                        default: () => [
                          props.back
                            ? h(ui.Button, {
                                icon: 'arrow-left',
                                accessibilityLabel: props.backLabel,
                                variant: 'ghost',
                                size: 'sm',
                                style: pointer,
                                onClick: () => emit('back'),
                              })
                            : slots.leading?.(),
                          h(ui.Text, {
                            motionSurface: toolbarTitle,
                            text: label,
                            variant: 'heading',
                            shrink: 1,
                          }),
                          props.refresh
                            ? refreshButton()
                            : h(
                                TopAction,
                                { source, distance: expanded() - minimum() },
                                {
                                  default: () =>
                                    h(ui.Button, {
                                      icon: 'arrow-up',
                                      accessibilityLabel: props.topLabel,
                                      variant: 'ghost',
                                      size: 'sm',
                                      style: pointer,
                                      onClick: () => control?.scrollToTop(),
                                    }),
                                },
                              ),
                          slots.actions?.(),
                        ],
                      },
                    ),
                },
              ),
              h(
                ui.Box,
                {
                  motionSurface: section,
                  height: props.refreshMode ? 36 : props.sectionHeight,
                  backgroundColor: theme.value.colors.surface,
                  style: overlay,
                },
                {
                  default: () =>
                    props.refreshMode
                      ? h(
                          ui.Row,
                          { gap: 'xs', align: 'center', paddingX: 'md', paddingY: 'xs' },
                          {
                            default: () => [
                              h(StatusMark, { state: state.value }),
                              h(ui.Text, {
                                text: status,
                                variant: 'caption',
                                tone: state.value === 'error' ? 'danger' : 'muted',
                                shrink: 1,
                                ...(platform === 'web'
                                  ? { role: 'status', 'aria-live': 'polite' }
                                  : {}),
                              }),
                            ],
                          },
                        )
                      : slots.section?.(),
                },
              ),
            ],
          },
        )
      }
    },
  })
  const MCollapsibleHeader = defineComponent({
    name: 'MCollapsibleHeader',
    inheritAttrs: false,
    props: collapsibleHeaderProps,
    emits: ['back'],
    setup(props, { attrs, slots, emit, expose }) {
      const inner = ref<{
        scrollToTop(animated?: boolean): void
        preserveAnchor(change: () => void | Promise<void>): Promise<void>
      }>()
      expose({
        preserveAnchor: (change: () => void | Promise<void>) =>
          inner.value ? inner.value.preserveAnchor(change) : Promise.resolve().then(change),
        scrollToTop: (animated = true) => inner.value?.scrollToTop(animated),
      })
      return () =>
        h(ScrollFrame, mergeProps(attrs, props, { ref: inner, onBack: () => emit('back') }), slots)
    },
  })
  const MRefreshControl = defineComponent({
    name: 'MRefreshControl',
    inheritAttrs: false,
    props: refreshControlProps,
    emits: ['stateChange', 'error'],
    setup(props, { attrs, slots, emit, expose }) {
      const inner = ref<{
        refresh(): Promise<boolean>
        cancel(): void
        preserveAnchor(change: () => void | Promise<void>): Promise<void>
      }>()
      expose({
        preserveAnchor: (change: () => void | Promise<void>) =>
          inner.value ? inner.value.preserveAnchor(change) : Promise.resolve().then(change),
        refresh: () => inner.value?.refresh() ?? Promise.resolve(false),
        cancel: () => inner.value?.cancel(),
      })
      return () =>
        h(
          ScrollFrame,
          mergeProps(attrs, props, {
            ref: inner,
            refreshMode: true,
            onStateChange: (s: RefreshState) => emit('stateChange', s),
            onError: (e: unknown) => emit('error', e),
          }),
          slots,
        )
    },
  })
  return { MCollapsibleHeader, MRefreshControl }
}
