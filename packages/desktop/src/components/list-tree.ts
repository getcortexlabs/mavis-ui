import { computed, defineComponent, h, nextTick } from 'vue'
import {
  choiceKey,
  resolveRadius,
  resolveSpace,
  treeBranch,
  treeEntries,
  type ChoiceValue,
  type TreeNode,
} from '@getcortexlabs/mavis-core'
import { treeViewProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MIcon, MText } from './text.js'

export const MTreeView = defineComponent({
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
    const host = useDesktopHost()
    const items = new Map<string, NativeNode>()
    const entries = computed(() => treeEntries(props.nodes, props.expanded))
    const isOpen = (key: ChoiceValue) => props.expanded.includes(key)
    function select(node: TreeNode) {
      if (!props.disabled && !node.disabled) emit('update:modelValue', node.key)
    }
    function toggle(node: TreeNode, open = !isOpen(node.key)) {
      if (
        props.disabled ||
        node.disabled ||
        !treeBranch(node) ||
        props.loadingKeys.includes(node.key) ||
        open === isOpen(node.key)
      )
        return
      emit(
        'update:expanded',
        open ? [...props.expanded, node.key] : props.expanded.filter((key) => key !== node.key),
      )
      if (open && node.children === undefined) emit('load', node)
    }
    function focus(key: ChoiceValue) {
      void nextTick(() => host.backend.focus(items.get(choiceKey(key)) ?? null))
    }
    /** Up and Down walk the visible rows, Right opens or enters a branch, Left closes or leaves it. */
    function keydown(node: TreeNode, event: KeyEvent) {
      if (event.mod || event.alt || props.disabled) return false
      const visible = entries.value.filter((entry) => !entry.node.disabled)
      const index = visible.findIndex((entry) => entry.node.key === node.key)
      let next: ChoiceValue | null | undefined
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
        else next = entries.value.find((entry) => entry.node.key === node.key)?.parent
      } else if (event.key === 'Enter' || event.key === ' ') select(node)
      else if (event.key.length === 1) {
        const order = [...visible.slice(index + 1), ...visible.slice(0, index + 1)]
        next = order.find((entry) =>
          entry.node.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
        )?.node.key
      } else return false
      if (next !== undefined && next !== null) focus(next)
      return true
    }
    return () => {
      const { colors } = theme.value
      const indent = resolveSpace(theme.value, 'lg')
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'sm'),
          ...hostAttrs('MTreeView', { id: props.id }, attrs),
        },
        [
          h(MText, { as: 'h2', variant: 'heading', text: props.label }),
          props.nodes.length
            ? h(
                'view',
                { direction: 'column', align: 'stretch', gap: 2, role: 'list', label: props.label },
                entries.value.map(({ node, level }) => {
                  const id = choiceKey(node.key)
                  const branch = treeBranch(node)
                  const open = isOpen(node.key)
                  const selected = props.modelValue === node.key
                  const busy = props.loadingKeys.includes(node.key)
                  const unavailable = props.disabled || node.disabled
                  return h(
                    'view',
                    {
                      key: id,
                      direction: 'row',
                      align: 'center',
                      gap: 4,
                      minHeight: 36,
                      paddingLeft: (level - 1) * indent,
                      paddingRight: 8,
                      radius: resolveRadius(theme.value, 'sm'),
                      backgroundColor: selected ? colors.primarySoft : undefined,
                      opacity: unavailable ? 0.45 : 1,
                    },
                    [
                      branch
                        ? h(
                            'press',
                            {
                              direction: 'row',
                              justify: 'center',
                              align: 'center',
                              width: 32,
                              height: 32,
                              shrink: 0,
                              focusable: false,
                              role: 'button',
                              label: `${node.label}: ${open ? props.expandedLabel : props.collapsedLabel}`,
                              disabled: unavailable || busy || undefined,
                              onPress: () => toggle(node),
                            },
                            [
                              h(MIcon, {
                                name: open ? 'chevron-down' : 'chevron-right',
                                size: 16,
                                tone: 'muted',
                              }),
                            ],
                          )
                        : h(
                            'view',
                            {
                              direction: 'row',
                              justify: 'center',
                              align: 'center',
                              width: 32,
                              height: 32,
                              shrink: 0,
                              accessibilityHidden: true,
                            },
                            [h(MIcon, { name: 'file', size: 16, tone: 'muted' })],
                          ),
                      h(
                        'press',
                        {
                          ref: (target: unknown) => {
                            if (target) items.set(id, target as NativeNode)
                            else items.delete(id)
                          },
                          direction: 'row',
                          align: 'center',
                          width: 0,
                          grow: 1,
                          minHeight: 32,
                          paddingX: 4,
                          role: 'button',
                          label: node.label,
                          disabled: unavailable || undefined,
                          focusColor: colors.primary,
                          onKey: (event: KeyEvent) => keydown(node, event),
                          onPress: () => select(node),
                        },
                        [
                          h(MText, {
                            text: node.label,
                            weight: selected ? '600' : undefined,
                            tone: selected ? 'primary' : 'text',
                            shrink: 1,
                          }),
                        ],
                      ),
                      busy
                        ? h(MText, {
                            text: props.loadingLabel,
                            variant: 'caption',
                            tone: 'muted',
                            shrink: 0,
                          })
                        : null,
                      selected ? h(MIcon, { name: 'check', size: 16, tone: 'primary' }) : null,
                    ],
                  )
                }),
              )
            : h(MText, { text: props.emptyLabel, tone: 'muted' }),
        ],
      )
    }
  },
})
