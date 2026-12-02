import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  provide,
  ref,
  watch,
  type Component,
  type PropType,
  type Ref,
  type SlotsType,
  type VNode,
} from 'vue'
import {
  resolveSpace,
  type IconName,
  type RefreshAction,
  type RefreshState,
} from '@getcortexlabs/mavis-core'
import {
  collapsibleHeaderProps,
  layoutDirection,
  refreshControlProps,
  useCachedActivity,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton } from './actions.js'
import { MRow } from './layout.js'
import { MIcon, MText } from './text.js'

const marks: Record<
  RefreshState,
  { name: IconName; tone: 'muted' | 'success' | 'danger' | 'primary' }
> = {
  idle: { name: 'arrow-down', tone: 'muted' },
  refreshing: { name: 'loader-circle', tone: 'primary' },
  success: { name: 'circle-check', tone: 'success' },
  error: { name: 'circle-alert', tone: 'danger' },
}
/** Where, along the collapse, the large title leaves and the one in the toolbar arrives. */
const titleFade = [0, 0.7] as const
const toolbarFade = [0.55, 0.95] as const
const handoff = (toolbarFade[0] + titleFade[1]) / 2
const fade = (progress: number, [from, to]: readonly [number, number]) =>
  Math.max(0, Math.min(1, (progress - from) / (to - from)))

const frameProps = {
  ...collapsibleHeaderProps,
  ...refreshControlProps,
  title: String,
  label: String,
  refresh: { type: Function as PropType<RefreshAction>, default: undefined },
  refreshMode: Boolean,
  /** The public component, for the errors that name it. */
  owner: { type: String, required: true as const },
}

/**
 * What stays in place above the scrolling content: the header that gives way as the content
 * moves under it, the toolbar and the pinned section. It reads the offset itself, so scrolling
 * renders this and not the rows.
 */
const Pinned = defineComponent({
  name: 'MavisScrollFramePinned',
  props: {
    ...frameProps,
    offset: { type: Object as PropType<Ref<number>>, required: true as const },
    state: { type: String as PropType<RefreshState>, required: true as const },
    expanded: { type: Number, required: true as const },
    minimum: { type: Number, required: true as const },
    section: { type: Number, required: true as const },
  },
  emits: { back: () => true, top: () => true, refresh: () => true },
  slots: Object as SlotsType<{
    artwork?: () => VNode[]
    leading?: () => VNode[]
    actions?: () => VNode[]
    section?: () => VNode[]
  }>,
  setup(props, { slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    return () => {
      const { colors } = theme.value
      const range = props.expanded - props.minimum
      const collapse = Math.min(range, Math.max(0, props.offset.value))
      const progress = collapse / range
      const compact = progress >= handoff
      const parallax = props.refreshMode || host.reducedMotion() ? 0 : collapse * props.parallax
      const name = props.title ?? props.label ?? ''
      const light = props.image ? { color: '#ffffff' } : undefined
      const busy = props.state === 'refreshing'
      const status = busy
        ? props.refreshingLabel
        : props.state === 'error'
          ? props.errorLabel
          : props.state === 'success'
            ? props.successLabel
            : props.refreshLabel
      const mark = marks[props.state]
      return [
        // A scrolling view cuts what it holds to its own box on both systems, so the artwork can
        // sit above the edge of a header that is getting shorter.
        h(
          'view',
          {
            key: 'header',
            layout: 'layers',
            alignSelf: 'start',
            height: props.expanded - collapse,
            passthrough: true,
          },
          [
            h('scroll', { layout: 'layers' }, [
              h(
                'view',
                {
                  layout: 'layers',
                  alignSelf: 'start',
                  height: props.expanded,
                  offsetY: parallax - collapse,
                  backgroundColor: colors.surface,
                },
                props.image
                  ? [h('image', { source: props.image, fit: 'cover', accessibilityHidden: true })]
                  : slots.artwork?.(),
              ),
              h(
                'view',
                {
                  direction: 'column',
                  justify: 'end',
                  align: 'stretch',
                  alignSelf: 'start',
                  height: props.expanded,
                  offsetY: -collapse,
                  paddingX: resolveSpace(theme.value, 'lg'),
                  paddingY: resolveSpace(theme.value, 'lg'),
                  gap: resolveSpace(theme.value, 'xs'),
                  backgroundColor: props.image ? '#00000080' : undefined,
                },
                [
                  h(MText, {
                    text: name,
                    variant: props.refreshMode ? 'heading' : 'title',
                    accessibilityHidden: compact,
                    native: { opacity: 1 - fade(progress, titleFade), ...light },
                  }),
                  props.subtitle
                    ? h(MText, {
                        text: props.subtitle,
                        tone: props.image ? 'text' : 'muted',
                        native: light,
                      })
                    : null,
                ],
              ),
            ]),
          ],
        ),
        h(
          MRow,
          {
            key: 'toolbar',
            align: 'center',
            justify: 'between',
            gap: 'sm',
            paddingX: 'sm',
            height: props.minimum,
            backgroundColor: colors.surface,
            native: { alignSelf: 'start' },
          },
          () => [
            props.back
              ? h(MButton, {
                  icon: 'arrow-left',
                  accessibilityLabel: props.backLabel,
                  variant: 'ghost',
                  size: 'sm',
                  onClick: () => emit('back'),
                })
              : slots.leading?.(),
            h(
              'view',
              { direction: 'column', align: 'stretch', width: 0, grow: 1, passthrough: true },
              [
                h(MText, {
                  text: name,
                  variant: 'heading',
                  wrap: false,
                  accessibilityHidden: !compact,
                  native: { opacity: fade(progress, toolbarFade) },
                }),
              ],
            ),
            props.refresh
              ? h(MButton, {
                  text: busy
                    ? props.cancelLabel
                    : props.state === 'error'
                      ? props.retryLabel
                      : props.refreshLabel,
                  icon: busy ? 'x' : 'refresh-cw',
                  variant: 'ghost',
                  size: 'sm',
                  disabled: props.disabled,
                  // The pull of a touch screen is a key here; cancelling stays a deliberate click.
                  shortcut: busy ? undefined : 'mod+r',
                  onClick: () => emit('refresh'),
                })
              : h('view', { direction: 'row', opacity: 0.5 + 0.5 * progress }, [
                  h(MButton, {
                    icon: 'arrow-up',
                    accessibilityLabel: props.topLabel,
                    variant: 'ghost',
                    size: 'sm',
                    onClick: () => emit('top'),
                  }),
                ]),
            slots.actions?.(),
          ],
        ),
        h(
          'view',
          {
            key: 'section',
            layout: 'layers',
            alignSelf: 'start',
            height: props.section,
            offsetY: props.expanded - collapse,
            hidden: props.section <= 0 || undefined,
            backgroundColor: colors.surface,
          },
          props.refreshMode
            ? [
                h(
                  MRow,
                  {
                    gap: 'xs',
                    align: 'center',
                    paddingX: 'md',
                    paddingY: 'xs',
                    native: { passthrough: true },
                  },
                  () => [
                    busy
                      ? h('spinner', { size: 16, color: colors.primary, shrink: 0 })
                      : h(MIcon, { name: mark.name, size: 16, tone: mark.tone }),
                    h(MText, {
                      text: status,
                      variant: 'caption',
                      tone: props.state === 'error' ? 'danger' : 'muted',
                      shrink: 1,
                      role: 'status',
                    }),
                  ],
                ),
              ]
            : slots.section?.(),
        ),
      ]
    }
  },
})

const ScrollFrame = defineComponent({
  name: 'MavisScrollFrame',
  inheritAttrs: false,
  props: frameProps,
  emits: {
    back: () => true,
    stateChange: (_state: RefreshState) => true,
    error: (_error: unknown) => true,
  },
  setup(props, { attrs, slots, emit, expose }) {
    const host = useDesktopHost()
    const active = useCachedActivity()
    const content = useNode()
    const rows = new Map<string, NativeNode>()
    const offset = ref(0)
    const state = ref<RefreshState>('idle')
    provide(layoutDirection, 'column')
    let request: AbortController | undefined
    let running: Promise<boolean> | undefined
    let revision = 0
    const expanded = () => (props.refreshMode ? 104 : props.expandedHeight)
    const minimum = () => (props.refreshMode ? 56 : props.collapsedHeight)
    const section = () => (props.refreshMode ? 36 : props.sectionHeight)
    const labels = () => ({
      idle: props.refreshLabel,
      refreshing: props.refreshingLabel,
      success: props.successLabel,
      error: props.errorLabel,
    })
    function setState(value: RefreshState) {
      if (state.value === value) return
      state.value = value
      emit('stateChange', value)
      if (value !== 'idle') host.backend.announce(labels()[value])
    }
    /** Moves the content once the layout has the height a change gave it. */
    function scrollTo(top: number) {
      host.afterLayout(() => {
        if (content.value) host.backend.scrollTo(content.value, 0, Math.max(0, top))
      })
    }
    /** The first row below the pinned edge, and how far from the top of the frame it is. */
    function anchor() {
      const edge = offset.value + minimum() + section()
      const found = props.itemKeys.findIndex((key) => {
        const frame = rows.get(key)?.frame
        return frame !== undefined && frame.y + frame.height > edge
      })
      const index = Math.max(0, found)
      const key = props.itemKeys[index]
      const frame = key === undefined ? undefined : rows.get(key)?.frame
      return frame && key !== undefined ? { key, index, top: frame.y - offset.value } : undefined
    }
    async function preserveAnchor(change: () => void | Promise<void>) {
      const saved = anchor()
      await change()
      await nextTick()
      if (!saved || !content.value) return
      await new Promise<void>((resolve) => host.afterLayout(resolve))
      const key = props.itemKeys.includes(saved.key)
        ? saved.key
        : props.itemKeys[Math.min(saved.index, props.itemKeys.length - 1)]
      const frame = key === undefined ? undefined : rows.get(key)?.frame
      if (!frame || !content.value) return
      const top = Math.max(0, frame.y - saved.top)
      if (top !== offset.value) host.backend.scrollTo(content.value, 0, top)
    }
    function cancel() {
      revision++
      request?.abort()
      request = undefined
      running = undefined
      if (state.value === 'refreshing') setState('idle')
    }
    function refresh(): Promise<boolean> {
      const action = props.refresh
      if (!action || props.disabled || !active.value) return Promise.resolve(false)
      if (running) return running
      const current = ++revision
      const abort = new AbortController()
      const valid = () => current === revision && !abort.signal.aborted
      request = abort
      setState('refreshing')
      const outcome = (async () => {
        try {
          await action({
            signal: abort.signal,
            get cancelled() {
              return !valid()
            },
            commit: async (change) => {
              if (!valid()) return false
              await preserveAnchor(async () => {
                if (valid()) await change()
              })
              return valid()
            },
          })
          if (!valid()) return false
          setState('success')
          return true
        } catch (error) {
          if (!valid()) return false
          setState('error')
          emit('error', error)
          return false
        } finally {
          if (request === abort) request = running = undefined
        }
      })()
      // A refresh that ends before it waits for anything has already cleared its place.
      if (request === abort) running = outcome
      return outcome
    }
    watch(
      () => props.disabled || !active.value,
      (stopped) => {
        if (stopped) cancel()
      },
    )
    watch(
      () => props.sourceKey,
      () => {
        cancel()
        setState('idle')
        scrollTo(0)
      },
    )
    // A header that changes size keeps the row that was under its edge where it was.
    watch(
      () => [expanded(), minimum(), section()] as const,
      (after, before) => {
        if (offset.value <= 0) return
        const range = before[0] - before[1]
        const delta =
          offset.value >= range
            ? after[0] - after[1] - range
            : after[0] + after[2] - before[0] - before[2]
        if (delta) scrollTo(offset.value + delta)
      },
    )
    onBeforeUnmount(cancel)
    expose({
      preserveAnchor,
      refresh,
      cancel,
      scrollToTop(animated = true) {
        if (content.value) host.backend.scrollTo(content.value, 0, 0, animated)
      },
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
      const keys = new Set(props.itemKeys)
      if (
        keys.size !== props.itemKeys.length ||
        keys.size > 1000 ||
        props.itemKeys.some((key) => typeof key !== 'string' || !key)
      )
        throw new TypeError('Scroll rows require up to 1000 unique nonempty string keys.')
      return h(
        'view',
        {
          layout: 'layers',
          height: props.height,
          shrink: 0,
          role: 'group',
          ...hostAttrs(props.owner, { id: props.id }, attrs),
          label: props.title ?? props.label,
        },
        [
          h(
            'scroll',
            {
              ref: content,
              scroll: 'y',
              direction: 'column',
              align: 'stretch',
              onScroll: (at: { y: number }) => {
                offset.value = at.y
              },
            },
            [
              h('view', {
                key: 'spacer',
                height: expanded() + section(),
                shrink: 0,
                accessibilityHidden: true,
              }),
              slots.default?.({ state: state.value, refresh, cancel }),
              props.itemKeys.map((key, index) =>
                h(
                  'view',
                  {
                    key,
                    ref: (node: unknown) => {
                      if (node) rows.set(key, node as NativeNode)
                      else rows.delete(key)
                    },
                    direction: 'column',
                    align: 'stretch',
                    shrink: 0,
                  },
                  slots.item?.({ itemKey: key, index }),
                ),
              ),
            ],
          ),
          h(
            Pinned,
            {
              ...props,
              offset,
              state: state.value,
              expanded: expanded(),
              minimum: minimum(),
              section: section(),
              onBack: () => emit('back'),
              onTop: () => content.value && host.backend.scrollTo(content.value, 0, 0, true),
              onRefresh: () => (state.value === 'refreshing' ? cancel() : void refresh()),
            },
            {
              artwork: slots.artwork,
              leading: slots.leading,
              actions: slots.actions,
              section: slots.section,
            },
          ),
        ],
      )
    }
  },
})

const Frame: Component = ScrollFrame

interface FrameHandle {
  preserveAnchor(change: () => void | Promise<void>): Promise<void>
  refresh(): Promise<boolean>
  cancel(): void
  scrollToTop(animated?: boolean): void
}
type RowSlot = (scope: { itemKey: string; index: number }) => VNode[]

/** Artwork and a title that give way to a toolbar as the content scrolls under them. */
export const MCollapsibleHeader = defineComponent({
  name: 'MCollapsibleHeader',
  inheritAttrs: false,
  props: collapsibleHeaderProps,
  emits: { back: () => true },
  slots: Object as SlotsType<{
    default?: () => VNode[]
    item?: RowSlot
    artwork?: () => VNode[]
    leading?: () => VNode[]
    actions?: () => VNode[]
    section?: () => VNode[]
  }>,
  setup(props, { attrs, slots, emit, expose }) {
    const inner = ref<FrameHandle>()
    expose({
      preserveAnchor: (change: () => void | Promise<void>) =>
        inner.value ? inner.value.preserveAnchor(change) : Promise.resolve().then(change),
      scrollToTop: (animated = true) => inner.value?.scrollToTop(animated),
    })
    return () =>
      h(
        Frame,
        mergeProps(attrs, props, {
          ref: inner,
          owner: 'MCollapsibleHeader',
          onBack: () => emit('back'),
        }),
        slots,
      )
  },
})

/** A scrolling region whose content is refreshed from a button or with mod+R. */
export const MRefreshControl = defineComponent({
  name: 'MRefreshControl',
  inheritAttrs: false,
  props: refreshControlProps,
  emits: { stateChange: (_state: RefreshState) => true, error: (_error: unknown) => true },
  slots: Object as SlotsType<{
    default?: (scope: {
      state: RefreshState
      refresh: () => Promise<boolean>
      cancel: () => void
    }) => VNode[]
    item?: RowSlot
  }>,
  setup(props, { attrs, slots, emit, expose }) {
    const inner = ref<FrameHandle>()
    expose({
      preserveAnchor: (change: () => void | Promise<void>) =>
        inner.value ? inner.value.preserveAnchor(change) : Promise.resolve().then(change),
      refresh: () => inner.value?.refresh() ?? Promise.resolve(false),
      cancel: () => inner.value?.cancel(),
    })
    return () =>
      h(
        Frame,
        mergeProps(attrs, props, {
          ref: inner,
          owner: 'MRefreshControl',
          refreshMode: true,
          onStateChange: (value: RefreshState) => emit('stateChange', value),
          onError: (error: unknown) => emit('error', error),
        }),
        slots,
      )
  },
})
