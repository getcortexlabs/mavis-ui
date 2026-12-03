import { defineComponent, h, provide, type SlotsType, type VNode } from 'vue'
import {
  listDetailEntrance,
  nonNegative,
  positiveSize,
  resolveSpace,
  type ListDetailKey,
  type ListDetailPane,
} from '@getcortexlabs/mavis-core'
import {
  layoutDirection,
  listDetailEmits,
  listDetailProps,
  useListDetail,
  useMavisTheme,
  type ListDetailDetailScope,
  type ListDetailEmptyScope,
  type ListDetailHost,
  type ListDetailListScope,
} from '@getcortexlabs/mavis-core/vue'
import { useNode } from '../context.js'
import type { NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton } from './actions.js'
import { useFrame } from './structure-frame.js'

const empty = Symbol('empty')
const nodeOf = (value: unknown) => {
  const node = ((value as { $el?: unknown } | null)?.$el ?? value) as NativeNode | undefined
  return node && typeof node === 'object' && 'kind' in node && node.native ? node : undefined
}
const inside = (node: NativeNode | null | undefined, ancestor: NativeNode | undefined) => {
  for (let current = node; current && ancestor; current = current.parent)
    if (current === ancestor) return true
  return false
}

/**
 * A list and the detail of its selected record: side by side from the breakpoint, one at a time
 * below it with a Back button. The detail is one subtree in both layouts, so a draft or a request
 * keeps its owner; the hidden pane takes no keyboard and the list keeps its scroll offset.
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
    const root = useNode()
    const list = useNode()
    const detail = useNode()
    const host = useFrame(root, (frame) => state.measure(frame.width))
    provide(layoutDirection, 'column')
    const rtl = () => props.direction === 'rtl'

    const rowNode = (key: ListDetailKey | null | undefined) =>
      key === null || key === undefined ? undefined : nodeOf(state.rowOf(key))
    const listHost: ListDetailHost = {
      focused() {
        const current = host.backend.focused()
        if (inside(current, list.value)) return 'list'
        if (inside(current, detail.value)) return 'detail'
        return null
      },
      anchor() {
        const pane = list.value
        if (!pane?.native || pane.props.hidden) return undefined
        const top = host.frameInWindow(pane).y
        // The first row that starts in view; a row cut at the top is the fallback.
        let whole: { key: ListDetailKey; y: number } | undefined
        let cut: { key: ListDetailKey; y: number } | undefined
        for (const [key, value] of state.rowEntries()) {
          const node = nodeOf(value)
          if (!node?.frame?.height) continue
          const frame = host.frameInWindow(node)
          if (frame.y + frame.height <= top + 1) continue
          if (frame.y >= top - 1) {
            if (!whole || frame.y < whole.y) whole = { key, y: frame.y }
          } else if (!cut || frame.y > cut.y) cut = { key, y: frame.y }
        }
        const best = whole ?? cut
        return best && { key: best.key, offset: best.y - top }
      },
      restore(anchor) {
        const { key, offset } = anchor as { key: ListDetailKey; offset: number }
        host.afterLayout(() => {
          const pane = list.value
          const node = rowNode(key)
          if (!pane?.native || !node) return
          const delta = host.frameInWindow(node).y - host.frameInWindow(pane).y - offset
          const current = host.backend.scrollOffset(pane)
          host.backend.scrollTo(pane, current.x, Math.max(0, current.y + delta))
        })
      },
      focus(pane, key) {
        host.afterLayout(() => {
          const target =
            pane === 'detail'
              ? detail.value && host.tabStops(detail.value)[0]
              : ((() => {
                  const row = rowNode(key)
                  return row && (row.kind === 'press' ? row : host.tabStops(row)[0])
                })() ??
                (list.value && host.tabStops(list.value)[0]))
          if (target && !host.closed) host.backend.focus(target)
        })
      },
      enter(pane: ListDetailPane) {
        const node = pane === 'detail' ? detail.value : list.value
        if (!node?.native || host.reducedMotion()) return undefined
        const { keyframes, transition } = listDetailEntrance(theme.value, pane, rtl())
        const motion = host.motion(node)
        const playback = motion.animate(keyframes, {
          type: transition.type,
          duration: transition.duration,
          ease: transition.ease,
          bounce: transition.bounce,
        })
        return {
          stop() {
            playback.cancel()
            if (node.native) motion.animate({ x: 0, opacity: 1 }, { reducedMotion: true })
          },
        }
      },
      release() {},
    }
    state.attach(listHost)

    return () => {
      state.check()
      const { colors } = theme.value
      const layout = state.layout.value
      const visible = state.panes.value
      const split = layout === 'split'
      const selected = props.selected
      const panes = [
        h(
          'scroll',
          {
            key: 'list',
            ref: list,
            scroll: 'y',
            direction: 'column',
            align: 'stretch',
            alignSelf: 'stretch',
            width: split ? props.listWidth : 0,
            grow: split ? 0 : 1,
            shrink: 0,
            hidden: !visible.list || undefined,
            role: 'group',
            label: props.listLabel,
          },
          slots.list?.({ selected, layout, select: state.select, row: state.row }),
        ),
        h('view', {
          key: 'divider',
          width: 1,
          shrink: 0,
          alignSelf: 'stretch',
          backgroundColor: colors.border,
          hidden: !split || undefined,
        }),
        h(
          'view',
          {
            key: 'detail',
            ref: detail,
            direction: 'column',
            align: 'stretch',
            alignSelf: 'stretch',
            width: 0,
            grow: 1,
            hidden: !visible.detail || undefined,
            role: 'group',
            label: props.detailLabel,
            backgroundColor: colors.background,
          },
          [
            split
              ? null
              : h(
                  'view',
                  {
                    key: 'bar',
                    direction: 'row',
                    align: 'center',
                    paddingX: resolveSpace(theme.value, 'sm'),
                    paddingY: resolveSpace(theme.value, 'xs'),
                    shrink: 0,
                  },
                  [
                    h(MButton, {
                      text: props.backLabel,
                      icon: rtl() ? 'arrow-right' : 'arrow-left',
                      variant: 'ghost',
                      size: 'sm',
                      onClick: state.back,
                    }),
                  ],
                ),
            h(
              'scroll',
              {
                key: 'content',
                scroll: 'y',
                direction: 'column',
                align: 'stretch',
                height: 0,
                grow: 1,
              },
              [
                h(
                  'view',
                  { key: selected ?? empty, direction: 'column', align: 'stretch' },
                  selected === null
                    ? slots.empty?.({ layout })
                    : slots.detail?.({ selected, layout, back: state.back }),
                ),
              ],
            ),
          ],
        ),
      ]
      return h(
        'view',
        {
          ref: root,
          direction: 'row',
          align: 'stretch',
          height: props.height === undefined ? undefined : positiveSize(props.height, 'height'),
          grow: nonNegative(props.grow, 'grow'),
          backgroundColor: colors.background,
          clip: true,
          role: 'group',
          ...hostAttrs('MListDetail', { id: props.id }, attrs),
          label: props.label,
        },
        rtl() ? panes.reverse() : panes,
      )
    }
  },
})
