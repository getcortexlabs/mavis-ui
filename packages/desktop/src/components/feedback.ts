import { defineComponent, h, mergeProps, onMounted, watch, type SlotsType, type VNode } from 'vue'
import { alertAppearance, checkAlertLabels, checkEmptyStateTitle } from '@getcortexlabs/mavis-core'
import {
  alertEmits,
  alertProps,
  emptyStateProps,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MIcon, MText } from './text.js'
import { MButton } from './actions.js'
import { MReveal } from './MReveal.js'

export const MAlert = defineComponent({
  name: 'MAlert',
  inheritAttrs: false,
  props: alertProps,
  emits: alertEmits,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const announce = () => {
      if (props.announce && props.open !== false)
        host.backend.announce([props.title, props.description].filter(Boolean).join('. '))
    }
    onMounted(announce)
    watch(() => [props.title, props.description, props.tone, props.open], announce)
    return () => {
      checkAlertLabels(props.title, props.dismissible, props.closeLabel)
      const { colors } = theme.value
      const appearance = alertAppearance[props.tone]
      const controlled = props.open !== undefined
      const notice = h(
        MColumn,
        mergeProps(attrs, {
          id: props.id,
          accessibilityHidden: props.accessibilityHidden,
          width: controlled ? undefined : props.width,
          grow: controlled ? undefined : props.grow,
          shrink: controlled ? undefined : props.shrink,
          padding: 'md',
          gap: 'md',
          radius: 'md',
          backgroundColor: colors.surface,
          native: { borderWidth: 1, borderColor: colors[appearance.tone] },
        }),
        {
          default: () => [
            h(
              MRow,
              { gap: 'sm', align: 'start' },
              {
                default: () => [
                  h(
                    MBox,
                    {
                      width: 32,
                      height: 32,
                      radius: 'sm',
                      shrink: 0,
                      backgroundColor: colors.elevated,
                    },
                    {
                      default: () =>
                        h(MIcon, {
                          name: appearance.icon,
                          tone: appearance.tone,
                          size: 20,
                          native: { alignSelf: 'center', justifySelf: 'center' },
                        }),
                    },
                  ),
                  h(
                    MColumn,
                    {
                      width: 0,
                      grow: 1,
                      gap: 'xs',
                      role: props.announce
                        ? props.tone === 'error'
                          ? 'alert'
                          : 'status'
                        : undefined,
                    },
                    {
                      default: () => [
                        h(MText, { text: props.title, weight: '600' }),
                        props.description
                          ? h(MText, { text: props.description, tone: 'muted' })
                          : null,
                      ],
                    },
                  ),
                  props.dismissible
                    ? h(MButton, {
                        icon: 'x',
                        variant: 'ghost',
                        size: 'sm',
                        accessibilityLabel: props.closeLabel,
                        shrink: 0,
                        onClick: () => {
                          emit('update:open', false)
                          emit('close')
                        },
                      })
                    : null,
                ],
              },
            ),
            slots.actions
              ? h(MRow, { gap: 'sm', wrap: true, align: 'start' }, { default: slots.actions })
              : null,
          ],
        },
      )
      return controlled
        ? h(
            MReveal,
            { show: props.open, width: props.width, grow: props.grow, shrink: props.shrink },
            { default: () => notice },
          )
        : notice
    }
  },
})

export const MEmptyState = defineComponent({
  name: 'MEmptyState',
  inheritAttrs: false,
  props: emptyStateProps,
  slots: Object as SlotsType<{ illustration?: () => VNode[]; actions?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    return () => {
      checkEmptyStateTitle(props.title)
      const { colors } = theme.value
      const size = props.compact ? 64 : 88
      const illustration = () =>
        slots.illustration?.() ??
        h(
          MBox,
          { width: size, height: size },
          {
            default: () => [
              h(MBox, {
                width: size,
                height: size,
                radius: 'full',
                backgroundColor: colors[props.tone === 'primary' ? 'primarySoft' : 'accentSoft'],
              }),
              h(MIcon, {
                name: props.icon,
                size: props.compact ? 28 : 36,
                tone: props.tone,
                native: { alignSelf: 'center', justifySelf: 'center' },
              }),
              h(MBox, {
                width: 18,
                height: 18,
                radius: 'full',
                backgroundColor: colors[props.tone === 'primary' ? 'accent' : 'primary'],
                native: { alignSelf: 'start', justifySelf: 'end' },
              }),
            ],
          },
        )
      return h(
        MColumn,
        mergeProps(attrs, {
          id: props.id,
          width: props.width,
          grow: props.grow,
          shrink: props.shrink,
          accessibilityHidden: props.accessibilityHidden,
          gap: props.compact ? 'md' : 'lg',
          padding: props.compact ? 'lg' : '2xl',
          align: 'stretch',
        }),
        {
          default: () => [
            h(MColumn, { align: 'center', accessibilityHidden: true }, { default: illustration }),
            h(
              MColumn,
              { gap: 'sm' },
              {
                default: () => [
                  h(MText, {
                    text: props.title,
                    variant: props.compact ? 'heading' : 'title',
                    as: props.titleAs,
                    align: 'center',
                  }),
                  props.description
                    ? h(MText, { text: props.description, tone: 'muted', align: 'center' })
                    : null,
                ],
              },
            ),
            slots.actions
              ? h(MRow, { gap: 'sm', wrap: true, justify: 'center' }, { default: slots.actions })
              : null,
          ],
        },
      )
    }
  },
})
