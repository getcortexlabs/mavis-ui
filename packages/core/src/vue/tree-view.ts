import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import { useComponentLayout, useComponentState } from './component-motion.js'
import {
  computed,
  defineComponent,
  h,
  mergeProps,
  nextTick,
  ref,
  watch,
  useId,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { choiceKey, type ChoiceValue } from '../choice.js'
import { treeBranch, treeEntries, type TreeNode } from '../discovery.js'
import { treeViewProps } from './discovery-props.js'
import { useMavisTheme } from './theme.js'
import { createSelectionMark, useCellMoment, useSettled } from './collection-motion.js'
import type { MomentMotion } from '../motion.js'

export function createTreeView(
  ui: {
    Column: Component
    Row: Component
    Text: Component
    Button: Component
    Reveal: Component
    Icon: Component
    Box: Component
    /** The renderer's reduced-motion reading; arriving children are skipped under it. */
    reduced?: MotionPreference
    focus?: (id: string) => void
    containsFocus?: (id: string) => boolean
  },
  platform: 'web' | 'native',
) {
  const Arrival = defineComponent({
    props: { appear: { type: [String, Boolean] as PropType<MomentMotion | false> }, index: Number },
    setup(props, { slots, expose }) {
      const moment = useCellMoment(
        () => props.appear ?? false,
        () => props.index ?? 0,
        () => 0,
        () => 'arrive',
      )
      expose({ settle: moment.settle })
      return () => h(ui.Box, { motionSurface: moment.surface }, slots)
    },
  })
  const Mark = createSelectionMark(ui)
  const BranchChildren = defineComponent({
    props: {
      nodes: { type: Array as PropType<readonly TreeNode[]>, required: true },
      ready: Boolean,
    },
    setup(props, { slots }) {
      const reduced = useReducedMotion(ui.reduced)
      const region = useComponentLayout(() => props.nodes.map((node) => node.key))
      // Children that arrive after the tree first painted, by opening a branch or loading it.
      const seen = new Map<string, number | false>()
      let batch = 0
      function arrival(key: ChoiceValue) {
        const id = choiceKey(key)
        if (!seen.has(id)) {
          const arrives = props.ready && !reduced()
          seen.set(id, arrives ? batch++ : false)
          if (arrives) void nextTick(() => (batch = 0))
        }
        return seen.get(id)!
      }
      return () =>
        h(
          ui.Column,
          { gap: 'xs', motionRegion: region, ...(platform === 'web' ? { role: 'group' } : {}) },
          () => slots.default?.({ arrival }),
        )
    },
  })
  const BranchToggle = defineComponent({
    props: { expanded: Boolean },
    setup(props, { attrs }) {
      const surface = useComponentState(() => ({ rotate: props.expanded ? 90 : 0 }), 'feedback')
      return () =>
        h(
          ui.Button,
          { ...attrs, variant: 'ghost' },
          {
            leading: () =>
              h(ui.Icon, {
                name: 'chevron-right',
                size: 18,
                motionSurface: surface,
                accessibilityHidden: true,
              }),
          },
        )
    },
  })
  return defineComponent({
    name: 'MTreeView',
    inheritAttrs: false,
    props: treeViewProps,
    emits: {
      'update:modelValue': (_key: ChoiceValue) => true,
      'update:expanded': (_keys: ChoiceValue[]) => true,
      load: (_node: TreeNode) => true,
    },
    setup(props, { attrs, emit }) {
      const { theme } = useMavisTheme()
      const layout = useComponentLayout(() => props.nodes.map((node) => node.key))
      const treeId = `m-tree-${useId()}`
      const settled = useSettled()
      const arrivals = new Map<string, { settle(): void }>()
      const entries = computed(() => treeEntries(props.nodes, props.expanded))
      const focused = ref<ChoiceValue | null>(props.modelValue)
      const idFor = (key: ChoiceValue) => `${treeId}-${encodeURIComponent(choiceKey(key))}`
      function isOpen(key: ChoiceValue) {
        return props.expanded.includes(key)
      }
      function select(node: TreeNode) {
        if (!props.disabled && !node.disabled) emit('update:modelValue', node.key)
      }
      function toggle(node: TreeNode, open = !isOpen(node.key)) {
        if (
          props.disabled ||
          node.disabled ||
          !treeBranch(node) ||
          props.loadingKeys.includes(node.key)
        )
          return
        if (open === isOpen(node.key)) return
        emit(
          'update:expanded',
          open ? [...props.expanded, node.key] : props.expanded.filter((key) => key !== node.key),
        )
        if (open && node.children === undefined) emit('load', node)
      }
      function focus(key: ChoiceValue) {
        focused.value = key
        void nextTick(() => ui.focus?.(idFor(key)))
      }
      watch(
        entries,
        (visible, previous) => {
          if (visible.some((entry) => entry.node.key === focused.value)) return
          const restore = focused.value !== null && ui.containsFocus?.(idFor(focused.value))
          // Prefer the collapsed ancestor; never reset a retained logical node by array index.
          let parent = previous?.find((entry) => entry.node.key === focused.value)?.parent
          while (parent != null && !visible.some((entry) => entry.node.key === parent))
            parent = previous?.find((entry) => entry.node.key === parent)?.parent
          focused.value = parent ?? visible.find((entry) => !entry.node.disabled)?.node.key ?? null
          if (restore && focused.value !== null) focus(focused.value)
        },
        { immediate: true },
      )
      function keydown(event: KeyboardEvent, node: TreeNode) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || props.disabled)
          return
        const visible = entries.value.filter((entry) => !entry.node.disabled)
        const index = visible.findIndex((entry) => entry.node.key === node.key)
        let next: ChoiceValue | undefined
        if (event.key === 'ArrowDown')
          next = visible[Math.min(visible.length - 1, index + 1)]?.node.key
        else if (event.key === 'ArrowUp') next = visible[Math.max(0, index - 1)]?.node.key
        else if (event.key === 'Home') next = visible[0]?.node.key
        else if (event.key === 'End') next = visible.at(-1)?.node.key
        else if (event.key === 'ArrowRight') {
          if (!isOpen(node.key)) toggle(node, true)
          else next = node.children?.find((child) => !child.disabled)?.key
        } else if (event.key === 'ArrowLeft') {
          if (isOpen(node.key)) toggle(node, false)
          else
            next = entries.value.find((entry) => entry.node.key === node.key)?.parent ?? undefined
        } else if (event.key === 'Enter' || event.key === ' ') select(node)
        else if (event.key.length === 1) {
          const order = [...visible.slice(index + 1), ...visible.slice(0, index + 1)]
          next = order.find((entry) =>
            entry.node.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
          )?.node.key
        } else return
        event.preventDefault()
        if (next !== undefined) focus(next)
      }
      function render(
        nodes: readonly TreeNode[],
        level = 1,
        arrival?: (key: ChoiceValue) => number | false,
      ): ReturnType<typeof h>[] {
        return nodes.map((node, index) => {
          const order = arrival?.(node.key) ?? false
          const branch = treeBranch(node),
            open = isOpen(node.key),
            selected = props.modelValue === node.key
          const busy = props.loadingKeys.includes(node.key)
          const unavailable = props.disabled || node.disabled
          const id = choiceKey(node.key)
          return h(ui.Column, { key: id, gap: 'none' }, () => [
            h(
              Arrival,
              {
                appear: order === false ? false : 'arrive',
                index: order === false ? 0 : order,
                ref: (instance: unknown) => {
                  if (instance) arrivals.set(id, instance as { settle(): void })
                  else arrivals.delete(id)
                },
              },
              () =>
                h(
                  ui.Row,
                  {
                    id: idFor(node.key),
                    gap: 'xs',
                    padding: 'xs',
                    radius: 'md',
                    backgroundColor: selected ? theme.value.colors.primarySoft : 'transparent',
                    ...(platform === 'web'
                      ? {
                          role: 'treeitem',
                          tabindex: !unavailable && focused.value === node.key ? 0 : -1,
                          'aria-level': level,
                          'aria-posinset': index + 1,
                          'aria-setsize': nodes.length,
                          'aria-selected': selected,
                          'aria-expanded': branch ? open : undefined,
                          'aria-disabled': unavailable || undefined,
                          'aria-busy': busy || undefined,
                          'aria-label': node.label,
                          onFocus: () => {
                            focused.value = node.key
                            arrivals.get(id)?.settle()
                          },
                          onKeydown: (event: KeyboardEvent) => keydown(event, node),
                        }
                      : {}),
                  },
                  () => [
                    branch
                      ? h(BranchToggle, {
                          expanded: open,
                          variant: 'ghost',
                          accessibilityLabel: `${node.label}: ${open ? props.expandedLabel : props.collapsedLabel}`,
                          disabled: unavailable || busy,
                          ...(platform === 'web' ? { tabindex: -1 } : {}),
                          onClick: () => toggle(node),
                        })
                      : h(ui.Icon, {
                          name: 'file',
                          tone: 'muted',
                          size: 18,
                          style: { margin: 12 },
                        }),
                    h(ui.Button, {
                      text: node.label,
                      style:
                        platform === 'web'
                          ? { justifyContent: 'flex-start', textAlign: 'start' }
                          : { textAlignment: 'left' },
                      variant: 'ghost',
                      grow: platform === 'web' ? 1 : 0,
                      shrink: 1,
                      disabled: unavailable,
                      ...(platform === 'web'
                        ? { tabindex: -1 }
                        : { accessibilityValue: selected ? 'Selected' : '' }),
                      onClick: () => select(node),
                    }),
                    busy
                      ? h(ui.Text, { text: props.loadingLabel, variant: 'caption', tone: 'muted' })
                      : null,
                    h(Mark, { selected }),
                  ],
                ),
            ),
            branch
              ? h(
                  ui.Reveal,
                  {
                    show: open,
                    style:
                      platform === 'web'
                        ? { paddingInlineStart: `${theme.value.space.lg}px` }
                        : { paddingLeft: theme.value.space.lg },
                  },
                  () =>
                    h(
                      BranchChildren,
                      { nodes: node.children ?? [], ready: settled.value },
                      {
                        default: ({ arrival }: { arrival: (key: ChoiceValue) => number | false }) =>
                          render(node.children ?? [], level + 1, arrival),
                      },
                    ),
                )
              : null,
          ])
        })
      }
      return () => {
        void entries.value
        return h(
          ui.Column,
          mergeProps(
            { id: props.id, gap: 'sm' },
            attrs,
            platform === 'web' ? { class: 'm-tree-view' } : {},
          ),
          () => [
            h(ui.Text, { as: 'h2', variant: 'heading', text: props.label }),
            props.nodes.length
              ? h(
                  ui.Column,
                  {
                    gap: 'xs',
                    motionRegion: layout,
                    ...(platform === 'web' ? { role: 'tree', 'aria-label': props.label } : {}),
                  },
                  () => render(props.nodes),
                )
              : h(ui.Text, { text: props.emptyLabel, tone: 'muted' }),
          ],
        )
      }
    },
  })
}
