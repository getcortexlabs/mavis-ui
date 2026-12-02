import { defineComponent, h, nextTick, onBeforeUnmount, provide, shallowRef, watch } from 'vue'
import {
  checkDialogLabels,
  checkSheetName,
  resolveSpace,
  type SheetCloseReason,
} from '@getcortexlabs/mavis-core'
import {
  dialogEmits,
  dialogProps,
  layoutDirection,
  sheetEmits,
  sheetProps,
  useButtonAction,
  useDialogState,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { checkRefused } from '../contract.js'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs, typography } from '../style.js'
import { MButton } from './actions.js'
import { Anchored, type AnchoredDismissal } from './anchored.js'
import { MIcon } from './text.js'
import { PanelHeader, nodeOf, scrimColor, surface, useEntrance, within } from './overlay.js'

/** The size a sheet takes: its content up to the window, or the whole window when fullscreen. */
const sheetWidth = 560
const dialogWidth = 420

/**
 * A panel in the middle of the window, over a scrim. Detents have no desktop form: a sheet is as
 * tall as its content, scrolling past the height of the window, or fills the window.
 */
export const MSheet = defineComponent({
  name: 'MSheet',
  inheritAttrs: false,
  props: sheetProps,
  emits: sheetEmits,
  setup(props, { attrs, slots, emit }) {
    useButtonAction()
    provide(layoutDirection, 'column')
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const panel = useNode()
    useEntrance(panel)
    let closing: SheetCloseReason | undefined
    function request(reason: SheetCloseReason) {
      if (!props.open || closing) return
      closing = reason
      emit('update:open', false)
      emit('close', reason)
      // The owner may keep the sheet open: then the next request is heard again.
      void nextTick(() => {
        if (props.open && closing === reason) closing = undefined
      })
    }
    watch(
      () => props.open,
      (open, was) => {
        if (open) {
          closing = undefined
          host.afterLayout(() => {
            if (props.open) emit('opened')
          })
        } else if (was && !closing) emit('close', 'program')
      },
      { immediate: true },
    )
    return () => {
      checkRefused('MSheet', props)
      const name = checkSheetName(props.title, props.accessibilityLabel)
      const title = props.title?.trim()
      const own = hostAttrs('MSheet', { id: props.id }, attrs)
      const pad = resolveSpace(theme.value, props.padding)
      return h(
        Anchored,
        {
          open: props.open,
          identifier: own.identifier as string | undefined,
          label: name,
          role: 'dialog',
          scrim: scrimColor,
          onDismiss: (reason: AnchoredDismissal) => {
            if (props.dismissible) request(reason === 'escape' ? 'escape' : 'backdrop')
          },
        },
        {
          default: ({ available }: { available: { width: number; height: number } }) =>
            h(
              'view',
              {
                ref: panel,
                direction: 'column',
                align: 'stretch',
                width: props.fullscreen ? available.width : Math.min(sheetWidth, available.width),
                height: props.fullscreen ? available.height : undefined,
                shrink: 1,
                ...surface(theme.value),
              },
              [
                title || props.dismissible
                  ? h(PanelHeader, {
                      title,
                      closeLabel: props.dismissible ? props.closeLabel : undefined,
                      paddingX: pad,
                      paddingTop: theme.value.space.sm,
                      onClose: () => request('button'),
                    })
                  : null,
                h(
                  'scroll',
                  {
                    scroll: 'y',
                    direction: 'column',
                    align: props.align ?? 'stretch',
                    gap: resolveSpace(theme.value, props.gap ?? 'none'),
                    paddingX: pad,
                    paddingY: pad,
                    grow: props.fullscreen ? 1 : 0,
                    shrink: 1,
                  },
                  slots.default?.(),
                ),
              ],
            ),
        },
      )
    }
  },
})

/**
 * A confirmation in the middle of the window. The keyboard starts on the confirm button, or on
 * Cancel when the tone is danger; Enter presses the button that has it and Escape cancels.
 */
export const MDialog = defineComponent({
  name: 'MDialog',
  inheritAttrs: false,
  props: dialogProps,
  emits: dialogEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const state = useDialogState(props, emit)
    const panel = useNode()
    const layer = shallowRef<{ node?: NativeNode }>()
    const cancel = shallowRef()
    const confirm = shallowRef()
    useEntrance(panel)
    const danger = () => props.tone === 'danger'
    function keys(event: KeyEvent) {
      if (event.key !== 'Enter' || event.mod || event.alt || event.shift) return false
      const node = layer.value?.node
      const focused = host.backend.focused()
      if (focused && !within(focused, node)) return false
      if (focused?.kind === 'press') {
        if (!focused.props.disabled) focused.props.onPress?.()
      } else if (danger()) state.request('cancel')
      else state.confirm()
      return true
    }
    let release: (() => void) | undefined
    watch(
      () => props.open,
      (open) => {
        release?.()
        release = open ? host.onKey(keys) : undefined
      },
      { immediate: true },
    )
    onBeforeUnmount(() => {
      release?.()
      release = undefined
    })
    return () => {
      checkRefused('MDialog', props)
      checkDialogLabels(props.title, props.confirmLabel, props.cancelLabel, props.loadingLabel)
      const own = hostAttrs('MDialog', { id: props.id }, attrs)
      const { colors, space } = theme.value
      const { target } = host.backend
      return h(
        Anchored,
        {
          ref: layer,
          open: props.open,
          identifier: own.identifier as string | undefined,
          label: props.title,
          role: 'dialog',
          scrim: scrimColor,
          initial: () => nodeOf(danger() ? cancel.value : confirm.value),
          onDismiss: (reason: AnchoredDismissal) =>
            state.request(reason === 'escape' ? 'escape' : 'backdrop'),
        },
        {
          default: ({ available }: { available: { width: number; height: number } }) =>
            h(
              'view',
              {
                ref: panel,
                direction: 'column',
                align: 'stretch',
                gap: space.md,
                width: Math.min(dialogWidth, available.width),
                paddingX: space.lg,
                paddingY: space.lg,
                shrink: 1,
                ...surface(theme.value),
              },
              [
                h(
                  'view',
                  {
                    width: 40,
                    height: 40,
                    radius: 20,
                    alignSelf: 'start',
                    layout: 'layers',
                    backgroundColor: danger() ? colors.elevated : colors.primarySoft,
                    accessibilityHidden: true,
                  },
                  [
                    h(MIcon, {
                      name: danger() ? 'triangle-alert' : 'circle-check',
                      tone: danger() ? 'danger' : 'primary',
                      size: 'lg',
                      native: { alignSelf: 'center', justifySelf: 'center' },
                    }),
                  ],
                ),
                h(
                  'scroll',
                  { scroll: 'y', direction: 'column', align: 'stretch', gap: space.sm, shrink: 1 },
                  [
                    h('text', {
                      text: props.title,
                      ...typography(theme.value, target, 'heading'),
                      color: colors.text,
                      heading: 2,
                    }),
                    props.description
                      ? h('text', {
                          text: props.description,
                          ...typography(theme.value, target, 'body'),
                          color: colors.muted,
                          selectable: true,
                        })
                      : null,
                  ],
                ),
                h('view', { direction: 'row', gap: space.sm, shrink: 0 }, [
                  h(MButton, {
                    ref: cancel,
                    grow: 1,
                    text: props.cancelLabel,
                    variant: 'secondary',
                    disabled: props.loading,
                    onClick: () => state.request('cancel'),
                  }),
                  h(MButton, {
                    ref: confirm,
                    grow: 1,
                    text: props.confirmLabel,
                    loading: props.loading,
                    loadingText: props.loadingLabel,
                    native: danger() ? { backgroundColor: colors.danger } : undefined,
                    onClick: state.confirm,
                  }),
                ]),
              ],
            ),
        },
      )
    }
  },
})
