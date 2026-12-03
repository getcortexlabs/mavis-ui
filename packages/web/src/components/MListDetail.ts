import {
  defineComponent,
  h,
  mergeProps,
  onMounted,
  shallowRef,
  watch,
  type SlotsType,
  type VNode,
} from 'vue'
import {
  listDetailEntrance,
  positiveSize,
  type ListDetailKey,
  type ListDetailPane,
} from '@getcortexlabs/mavis-core'
import {
  listDetailEmits,
  listDetailProps,
  useListDetail,
  useMavisTheme,
  viewAttrs,
  type ListDetailDetailScope,
  type ListDetailEmptyScope,
  type ListDetailHost,
  type ListDetailListScope,
} from '@getcortexlabs/mavis-core/vue'
import { useContentWidth } from '../content-width.js'
import { useMotionContext } from '../motion-context.js'
import { webAttrs } from '../style.js'
import { MButton } from './MButton.js'

const empty = Symbol('empty')
const focusable =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
const element = (value: unknown) => {
  const node = (value as { $el?: unknown } | null)?.$el ?? value
  return node instanceof HTMLElement && node.isConnected ? node : undefined
}

/**
 * A list and the detail of its selected record: side by side from the breakpoint, one at a time
 * below it. Both panes stay laid out in either layout, so the detail keeps one owner, the list its
 * scroll position, and a hidden pane is inert rather than unmounted.
 */
export const MListDetail = defineComponent({
  name: 'MListDetail',
  inheritAttrs: false,
  props: listDetailProps,
  emits: listDetailEmits,
  slots: Object as SlotsType<{
    list?: (scope: ListDetailListScope) => VNode[]
    detail?: (scope: ListDetailDetailScope) => VNode[]
    empty?: (scope: ListDetailEmptyScope) => VNode[]
  }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const state = useListDetail(props, emit)
    const root = shallowRef<HTMLElement>()
    const list = shallowRef<HTMLElement>()
    const detail = shallowRef<HTMLElement>()
    const content = shallowRef<HTMLElement>()
    const bar = shallowRef<HTMLElement>()
    const width = useContentWidth(root, () => props.layout === 'auto')
    watch(width, (value) => {
      if (value !== undefined) state.measure(value)
    })
    const context = useMotionContext()
    let lease: ReturnType<typeof context.acquire> | undefined
    const rtl = () =>
      props.direction
        ? props.direction === 'rtl'
        : !!root.value && getComputedStyle(root.value).direction === 'rtl'
    const cleanups = new Set<() => void>()

    function rowFor(key: ListDetailKey | null | undefined) {
      if (key === null || key === undefined || !list.value) return undefined
      return (
        element(state.rowOf(key)) ??
        list.value.querySelector<HTMLElement>(
          `[data-mavis-focus-key="${CSS.escape(String(key))}"]`,
        ) ??
        undefined
      )
    }
    function focusOn(target: HTMLElement) {
      // A heading or a pane takes the focus for this move only, as a route's heading does.
      if (!target.matches(focusable) && !target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1')
        target.setAttribute('data-mavis-moved-focus', '')
        const cleanup = () => {
          cleanups.delete(cleanup)
          target.removeEventListener('blur', cleanup)
          target.removeAttribute('data-mavis-moved-focus')
          if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex')
        }
        cleanups.add(cleanup)
        target.addEventListener('blur', cleanup, { once: true })
      }
      target.focus({ preventScroll: true })
    }
    function reveal(pane: HTMLElement, target: HTMLElement) {
      const frame = pane.getBoundingClientRect()
      const box = target.getBoundingClientRect()
      if (box.top < frame.top) pane.scrollTop -= frame.top - box.top
      else if (box.bottom > frame.bottom)
        pane.scrollTop += Math.min(box.bottom - frame.bottom, box.top - frame.top)
    }
    const host: ListDetailHost = {
      focused() {
        const active = root.value?.ownerDocument.activeElement ?? null
        if (active && list.value?.contains(active)) return 'list'
        if (active && detail.value?.contains(active)) return 'detail'
        return null
      },
      anchor() {
        const pane = list.value
        if (!pane?.isConnected) return undefined
        const top = pane.getBoundingClientRect().top
        // The first row that starts in view: a row cut at the top changes height when the list
        // reflows, so anchoring it would drift.
        let cut: { key: string; offset: number } | undefined
        for (const row of pane.querySelectorAll<HTMLElement>('[data-mavis-focus-key]')) {
          const box = row.getBoundingClientRect()
          if (!box.height || box.bottom <= top + 1) continue
          const found = { key: row.getAttribute('data-mavis-focus-key')!, offset: box.top - top }
          if (box.top >= top - 1) return found
          cut ??= found
        }
        return cut
      },
      restore(anchor) {
        const pane = list.value
        const { key, offset } = anchor as { key: string; offset: number }
        const row = pane?.querySelector<HTMLElement>(`[data-mavis-focus-key="${CSS.escape(key)}"]`)
        if (!pane || !row) return
        pane.scrollTop +=
          row.getBoundingClientRect().top - pane.getBoundingClientRect().top - offset
      },
      focus(pane, key) {
        if (pane === 'detail') {
          const target =
            content.value?.querySelector<HTMLElement>('[data-mavis-route-focus]') ??
            content.value?.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6, [role="heading"]') ??
            bar.value?.querySelector<HTMLElement>('button') ??
            detail.value
          if (target?.isConnected) focusOn(target)
          return
        }
        const scroller = list.value
        if (!scroller) return
        const row = rowFor(key)
        const target =
          (row && (row.matches(focusable) ? row : row.querySelector<HTMLElement>(focusable))) ??
          row ??
          scroller.querySelector<HTMLElement>(focusable) ??
          scroller
        focusOn(target)
        if (target !== scroller) reveal(scroller, target)
      },
      enter(pane: ListDetailPane) {
        const target = pane === 'detail' ? detail.value : list.value
        if (!target?.isConnected) return undefined
        lease ??= context.acquire(target.ownerDocument)
        const runtime = lease.runtime
        const { keyframes, transition } = listDetailEntrance(theme.value, pane, rtl())
        const playback = runtime.animate(target, keyframes, transition)
        return {
          stop() {
            playback.stop()
            if (target.isConnected) runtime.set(target, { opacity: 1, x: 0 })
          },
        }
      },
      release() {
        for (const cleanup of [...cleanups]) cleanup()
        if (!lease) return
        for (const target of [list.value, detail.value]) if (target) lease.runtime.release(target)
        lease.release()
        lease = undefined
      },
    }
    onMounted(() => state.attach(host))

    return () => {
      state.check()
      const { colors } = theme.value
      const layout = state.layout.value
      const visible = state.panes.value
      const split = layout === 'split'
      const selected = props.selected
      const reverse = props.direction === 'rtl'
      return h(
        'div',
        mergeProps(
          {
            ref: root,
            class: 'm-list-detail',
            role: 'group',
            'aria-label': props.label,
            dir: props.direction,
            'data-layout': layout,
            style: {
              display: 'grid',
              position: 'relative',
              boxSizing: 'border-box',
              minWidth: 0,
              overflow: 'hidden',
              gridTemplateColumns: split ? `${props.listWidth}px minmax(0, 1fr)` : 'minmax(0, 1fr)',
              gridTemplateRows: 'minmax(0, 1fr)',
              height:
                props.height === undefined
                  ? undefined
                  : `${positiveSize(props.height, 'height')}px`,
              flex: props.grow ? `${props.grow} 1 0px` : undefined,
              minHeight: props.grow ? 0 : undefined,
              backgroundColor: colors.background,
              color: colors.text,
            },
          },
          webAttrs({ ...attrs, ...viewAttrs({ id: props.id }) }),
        ),
        [
          h(
            'section',
            {
              ref: list,
              class: 'm-list-detail-list',
              'aria-label': props.listLabel,
              inert: !visible.list || undefined,
              style: {
                gridArea: '1 / 1',
                minWidth: 0,
                minHeight: 0,
                overflow: 'auto',
                visibility: visible.list ? undefined : 'hidden',
                borderInlineEnd: split ? `1px solid ${colors.border}` : undefined,
              },
            },
            slots.list?.({ selected, layout, select: state.select, row: state.row }),
          ),
          h(
            'section',
            {
              ref: detail,
              class: 'm-list-detail-detail',
              'aria-label': props.detailLabel,
              inert: !visible.detail || undefined,
              style: {
                gridArea: split ? '1 / 2' : '1 / 1',
                display: 'flex',
                flexDirection: 'column',
                minWidth: 0,
                minHeight: 0,
                visibility: visible.detail ? undefined : 'hidden',
                backgroundColor: colors.background,
              },
            },
            [
              split
                ? null
                : h(
                    'div',
                    {
                      ref: bar,
                      class: 'm-list-detail-bar',
                      style: {
                        display: 'flex',
                        padding: '8px',
                        borderBottom: `1px solid ${colors.border}`,
                      },
                    },
                    [
                      h(MButton, {
                        text: props.backLabel,
                        icon: reverse ? 'arrow-right' : 'arrow-left',
                        variant: 'ghost',
                        size: 'sm',
                        onClick: state.back,
                      }),
                    ],
                  ),
              h(
                'div',
                {
                  key: selected ?? empty,
                  ref: content,
                  class: 'm-list-detail-content',
                  style: { flex: '1 1 auto', minHeight: 0, overflow: 'auto' },
                },
                selected === null
                  ? slots.empty?.({ layout })
                  : slots.detail?.({ selected, layout, back: state.back }),
              ),
            ],
          ),
        ],
      )
    }
  },
})
