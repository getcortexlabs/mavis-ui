import { computed, defineComponent, h, onBeforeUpdate, onUpdated, useId, watch } from 'vue'
import {
  choiceKey,
  pagination,
  resolveSpace,
  validateSteps,
  type ChoiceValue,
} from '@getcortexlabs/mavis-core'
import {
  createTurn,
  paginationProps,
  stepsProps,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DesktopHost } from '../host.js'
import type { NativeNode } from '../node.js'
import { typography } from '../style.js'
import { MButton } from './actions.js'
import { ownAttrs } from './navigation.js'
import { MIcon } from './text.js'
import { MBox } from './layout.js'

const within = (node: NativeNode | null | undefined, root: NativeNode | undefined) => {
  for (let current = node; current; current = current.parent) if (current === root) return true
  return false
}

const attached = (host: DesktopHost, node: NativeNode) => within(node, host.root)

const marker = { width: 18, height: 3 }

export const MPagination = defineComponent({
  name: 'MPagination',
  inheritAttrs: false,
  props: paginationProps,
  emits: { 'update:modelValue': (_page: number) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const root = useNode()
    const generated = `m-pagination-${useId()}`
    const base = () => (attrs.id as string | undefined) ?? generated
    const pages = computed(() =>
      pagination(props.total, props.pageSize, props.modelValue, props.siblingCount),
    )
    // The status is a polite announcement of what the host loaded.
    watch(
      () => props.statusText,
      (text) => {
        if (text) host.backend.announce(text)
      },
    )
    // A page action that had the keyboard and then left or was disabled gives it to the current
    // page once the request is over, unless the keyboard went somewhere else meanwhile.
    let previous: NativeNode | undefined
    onBeforeUpdate(() => {
      const focused = host.backend.focused()
      if (!previous && focused && within(focused, root.value)) previous = focused
    })
    onUpdated(() => {
      if (!previous || props.loading) return
      const left = previous
      previous = undefined
      host.afterLayout(() => {
        const focused = host.backend.focused()
        if (focused && focused !== left) return
        if (attached(host, left) && !left.props.disabled) return
        const current = host.find(`${base()}-page-${props.modelValue}`)
        if (current && !current.props.disabled) host.backend.focus(current)
      })
    })
    const request = (page: number | null) => {
      if (page !== null && page !== props.modelValue && !props.disabled && !props.loading)
        emit('update:modelValue', page)
    }
    return () => {
      if (!props.label.trim()) throw new TypeError('Pagination requires a navigation label.')
      const { colors } = theme.value
      const target = host.backend.target
      const state = pages.value
      const text = (value: string, color: string) =>
        h('text', { text: value, ...typography(theme.value, target, 'caption'), color })
      return h(
        'view',
        {
          ref: root,
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'sm'),
          role: 'group',
          label: props.label,
          ...ownAttrs('MPagination', {}, attrs),
        },
        [
          props.statusText ? text(props.statusText, colors.muted) : null,
          state.count === 0 ? text(props.emptyLabel, colors.muted) : null,
          state.outOfRange ? text(props.invalidPageLabel, colors.danger) : null,
          h(
            'view',
            {
              direction: 'row',
              wrap: true,
              align: 'start',
              gap: resolveSpace(theme.value, 'sm'),
            },
            [
              h(MButton, {
                key: 'previous',
                variant: 'secondary',
                size: 'sm',
                text: props.previousLabel,
                disabled: props.disabled || state.previous === null,
                loading: props.loading,
                loadingText: props.previousLabel,
                loadingIndicator: 'none',
                onClick: () => request(state.previous),
              }),
              ...state.items.map((item) =>
                item.kind === 'gap'
                  ? h(
                      'view',
                      {
                        key: item.key,
                        direction: 'row',
                        align: 'center',
                        height: theme.value.control.sm.height,
                        accessibilityHidden: true,
                      },
                      [
                        h('text', {
                          text: '…',
                          ...typography(theme.value, target, 'body'),
                          color: colors.muted,
                        }),
                      ],
                    )
                  : h(
                      'view',
                      { key: item.page, direction: 'column', align: 'center', gap: 3 },
                      (() => {
                        const current = item.page === props.modelValue
                        return [
                          h(MButton, {
                            id: `${base()}-page-${item.page}`,
                            text: String(item.page),
                            accessibilityLabel: `${props.pageLabel} ${item.page}${current ? `. ${props.currentLabel}` : ''}`,
                            variant: current ? 'primary' : 'ghost',
                            size: 'sm',
                            disabled: props.disabled,
                            loading: props.loading,
                            loadingText: String(item.page),
                            loadingIndicator: 'none',
                            onClick: () => request(item.page),
                          }),
                          h('view', {
                            ...marker,
                            radius: 2,
                            backgroundColor: current ? colors.primary : undefined,
                            accessibilityHidden: true,
                          }),
                        ]
                      })(),
                    ),
              ),
              h(MButton, {
                key: 'next',
                variant: 'secondary',
                size: 'sm',
                text: props.nextLabel,
                disabled: props.disabled || state.next === null,
                loading: props.loading,
                loadingText: props.nextLabel,
                loadingIndicator: 'none',
                onClick: () => request(state.next),
              }),
            ],
          ),
        ],
      )
    }
  },
})

const Turn = createTurn({ Box: MBox })

export const MSteps = defineComponent({
  name: 'MSteps',
  inheritAttrs: false,
  props: stepsProps,
  emits: { 'update:modelValue': (_value: ChoiceValue) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    return () => {
      if (!props.label.trim()) throw new TypeError('Steps require a navigation label.')
      validateSteps(props.steps, props.modelValue)
      const { colors } = theme.value
      const target = host.backend.target
      const position = props.steps.findIndex((step) => step.value === props.modelValue)
      return h(
        'view',
        {
          direction: 'row',
          align: 'start',
          gap: resolveSpace(theme.value, 'xs'),
          role: 'group',
          label: props.label,
          ...ownAttrs('MSteps', {}, attrs),
        },
        props.steps.map((step, index) => {
          const current = step.value === props.modelValue
          const done = step.status === 'complete'
          const failed = step.status === 'error'
          const last = index === props.steps.length - 1
          const status = [
            current ? props.currentLabel : '',
            failed ? props.errorLabel : done ? props.completeLabel : '',
          ]
            .filter(Boolean)
            .join(' · ')
          const ink = current ? 'onPrimary' : failed ? 'danger' : done ? 'primary' : 'muted'
          const disabled = props.disabled || step.disabled || (props.loading && !current)
          return h(
            'view',
            {
              key: choiceKey(step.value),
              direction: 'column',
              align: 'stretch',
              gap: resolveSpace(theme.value, 'xs'),
              grow: last ? 0 : 1,
              shrink: 1,
            },
            [
              h(
                'view',
                { direction: 'row', align: 'center', gap: resolveSpace(theme.value, 'xs') },
                [
                  h(
                    'press',
                    {
                      direction: 'row',
                      justify: 'center',
                      align: 'center',
                      width: 32,
                      height: 32,
                      radius: 16,
                      shrink: 0,
                      backgroundColor: current
                        ? colors.primary
                        : done
                          ? colors.primarySoft
                          : colors.elevated,
                      borderWidth: failed ? 1 : undefined,
                      borderColor: failed ? colors.danger : undefined,
                      opacity: disabled && !current ? 0.45 : 1,
                      disabled: disabled || undefined,
                      busy: (props.loading && current) || undefined,
                      focusColor: colors.primary,
                      role: 'button',
                      label: `${index + 1}. ${step.label}${status ? `. ${status}` : ''}`,
                      onPress: () => {
                        if (!props.disabled && !props.loading && !step.disabled && !current)
                          emit('update:modelValue', step.value)
                      },
                    },
                    [
                      // A step that starts loading, completes or fails turns its mark into the next.
                      h(
                        Turn,
                        {
                          value:
                            props.loading && current
                              ? 'loading'
                              : failed
                                ? 'error'
                                : done
                                  ? 'complete'
                                  : 'number',
                          ink,
                          label: String(index + 1),
                        },
                        {
                          default: ({
                            value,
                            ink: markInk,
                            label,
                          }: {
                            value: string
                            ink: typeof ink
                            label: string
                            leaving: boolean
                          }) =>
                            value === 'loading'
                              ? h(MIcon, { name: 'ellipsis', size: 'sm', tone: markInk })
                              : value === 'error' || value === 'complete'
                                ? h(MIcon, {
                                    name: value === 'error' ? 'circle-alert' : 'check',
                                    size: 'sm',
                                    tone: markInk,
                                  })
                                : h('text', {
                                    text: label,
                                    ...typography(theme.value, target, 'caption', '700'),
                                    color: colors[markInk],
                                    maxLines: 1,
                                    accessibilityHidden: true,
                                  }),
                        },
                      ),
                    ],
                  ),
                  last
                    ? null
                    : h('view', {
                        width: 0,
                        grow: 1,
                        height: 3,
                        radius: 2,
                        backgroundColor: index < position ? colors.primary : colors.border,
                        accessibilityHidden: true,
                      }),
                ],
              ),
              h('text', {
                text: step.label,
                ...typography(theme.value, target, 'caption', '600'),
                color: failed ? colors.danger : current || done ? colors.text : colors.muted,
                accessibilityHidden: true,
              }),
              status
                ? h('text', {
                    text: status,
                    ...typography(theme.value, target, 'caption'),
                    color: failed ? colors.danger : colors.muted,
                    accessibilityHidden: true,
                  })
                : null,
            ],
          )
        }),
      )
    }
  },
})
