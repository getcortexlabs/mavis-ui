import { pivot, trackPresses, useOverlayTransition } from '../overlay-motion.js'
import {
  defineComponent,
  h,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  Transition,
  useId,
  watch,
} from 'vue'
import type { WebInteractiveModal } from '@rafaelaugusto/jolt/web'
import { useMotionContext, type WebMotionContext } from '../motion-context.js'
import {
  useButtonAction,
  dialogProps,
  dialogEmits,
  useDialogState,
  useMavisTheme,
  useCachedActivity,
} from '@getcortexlabs/mavis-core/vue'
import { checkDialogLabels, fontFamily } from '@getcortexlabs/mavis-core'
import { MButton } from './MButton.js'
import { MIcon } from './MIcon.js'
import { interactiveModal } from '@rafaelaugusto/jolt/web/interactive-navigation'

export const MDialog = defineComponent({
  name: 'MDialog',
  inheritAttrs: false,
  props: dialogProps,
  emits: dialogEmits,
  setup(props, { emit }) {
    useButtonAction()
    const active = useCachedActivity()
    const state = useDialogState(
      {
        get open() {
          return active.value && props.open
        },
        get loading() {
          return props.loading
        },
        get dismissible() {
          return props.dismissible
        },
      },
      emit,
    )
    const { theme } = useMavisTheme()
    let presses: ReturnType<typeof trackPresses> | undefined
    // Grow out of the control that opened the dialog; programmatic openings keep the lift.
    const transition = useOverlayTransition({
      offset: 8,
      grows: (element) => {
        // A press inside the focused element is more precise: Safari focuses the scrolling
        // screen around a clicked button instead of the button itself.
        const press = presses?.recent()
        const source =
          press && (!opener || opener === element.ownerDocument.body || opener.contains(press))
            ? press
            : opener
        if (!source?.isConnected || element.contains(source)) return false
        return pivot(element as HTMLElement, source.getBoundingClientRect())
      },
    })
    onMounted(() => {
      presses ??= trackPresses(document)
    })
    onActivated(() => {
      presses ??= trackPresses(document)
    })
    const titleId = `m-dialog-${useId()}`
    let current: HTMLDialogElement | undefined
    let opener: HTMLElement | undefined
    let overflow: string | undefined
    let outside = false
    const context = useMotionContext()
    let motion: WebInteractiveModal | undefined,
      lease: ReturnType<WebMotionContext['acquire']> | undefined,
      owned: HTMLDialogElement | undefined
    let entered: (() => void) | undefined, left: (() => void) | undefined
    const releaseMotion = () => {
      const control = motion
      motion = undefined
      control?.dispose()
      if (owned?.isConnected) lease?.runtime.release(owned)
      lease?.release()
      lease = owned = undefined
      entered?.()
      entered = undefined
      left?.()
      left = undefined
    }
    function release(element: HTMLDialogElement) {
      releaseMotion()
      if (element.open) element.close()
      if (current !== element || props.open) return
      current = undefined
      if (overflow !== undefined && document.body.style.overflow === 'hidden')
        document.body.style.overflow = overflow
      overflow = undefined
      if (opener?.isConnected) opener.focus({ preventScroll: true })
      opener = undefined
    }
    function enter(element: Element, done?: () => void) {
      const dialog = element as HTMLDialogElement
      if (current !== dialog) {
        opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
        overflow ??= document.body.style.overflow
      }
      current = dialog
      document.body.style.overflow = 'hidden'
      if (props.interactive) {
        entered = done
        lease = context.acquire(dialog.ownerDocument)
        owned = dialog
        motion = interactiveModal(lease.runtime, dialog, {
          handle: dialog.querySelector<HTMLElement>('.m-dialog-title')!,
          canBegin: () => props.open && props.dismissible && !props.loading,
          onState(value) {
            dialog.dataset.motionState = value
            if (value === 'open') {
              entered?.()
              entered = undefined
            }
            if (value === 'closing' && props.open) {
              state.request('swipe')
              void nextTick(() => {
                if (props.open) motion?.cancel()
              })
            }
            if (value === 'closed') {
              left?.()
              left = undefined
            }
          },
        })
        motion.open()
      } else if (!dialog.open) dialog.showModal()
      focusDialog(dialog)
    }
    function focusDialog(dialog: HTMLDialogElement) {
      const cancel = dialog.querySelector<HTMLButtonElement>('[data-dialog-cancel]')
      const panel = dialog.querySelector<HTMLElement>('.m-dialog-panel')
      ;(cancel && !cancel.disabled ? cancel : panel)?.focus({ preventScroll: true })
    }
    function trap(event: KeyboardEvent) {
      if (event.key !== 'Tab' || !current) return
      const controls = [...current.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
      const first = controls[0],
        last = controls[controls.length - 1]
      if (!first) {
        event.preventDefault()
        current.querySelector<HTMLElement>('.m-dialog-panel')?.focus()
      } else if (
        event.shiftKey &&
        (document.activeElement === first ||
          !controls.includes(document.activeElement as HTMLButtonElement))
      ) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    watch(
      () => props.loading,
      (loading) => {
        if (loading)
          current?.querySelector<HTMLElement>('.m-dialog-panel')?.focus({ preventScroll: true })
      },
    )
    const cleanup = () => {
      releaseMotion()
      if (current?.open) current.close()
      if (overflow !== undefined && document.body.style.overflow === 'hidden')
        document.body.style.overflow = overflow
      if (opener?.isConnected) opener.focus({ preventScroll: true })
      current = opener = undefined
    }
    function forget() {
      presses?.release()
      presses = undefined
    }
    onBeforeUnmount(() => {
      cleanup()
      forget()
    })
    onDeactivated(() => {
      state.request('navigation')
      cleanup()
      forget()
    })
    return () => {
      checkDialogLabels(props.title, props.confirmLabel, props.cancelLabel, props.loadingLabel)
      const { colors, radius, typography } = theme.value
      const danger = props.tone === 'danger'
      return h(
        Transition,
        {
          name: 'm-dialog',
          ...transition,
          onEnter: props.interactive
            ? (element: Element, done: () => void) => enter(element, done)
            : (element: Element, done: () => void) => {
                enter(element)
                transition.onEnter(element, done)
              },
          onLeave: props.interactive
            ? (_element: Element, done: () => void) => {
                left = done
                if (!motion || motion.state === 'closed' || motion.state === 'disposed') {
                  left = undefined
                  done()
                } else motion.close()
              }
            : transition.onLeave,
          onAfterLeave: (element: Element) => {
            transition.onAfterLeave(element)
            release(element as HTMLDialogElement)
            state.left()
          },
        },
        {
          default: () =>
            state.visible.value
              ? h(
                  'dialog',
                  {
                    id: props.id,
                    class: 'm-dialog',
                    'aria-labelledby': titleId,
                    'aria-describedby': props.description ? `${titleId}-description` : undefined,
                    'aria-busy': props.loading ? 'true' : undefined,
                    style: {
                      color: colors.text,
                      colorScheme: theme.value.appearance,
                      '--m-focus': colors.primary,
                    },
                    onCancel: (event: Event) => {
                      event.preventDefault()
                      if (props.interactive) event.stopImmediatePropagation()
                      state.request('escape')
                    },
                    onClose: (event: Event) => {
                      const element = event.target as HTMLDialogElement
                      if (element !== current || element.open || !props.open) return
                      state.request('escape')
                      void nextTick(() => {
                        if (
                          current !== element ||
                          !element.isConnected ||
                          element.open ||
                          !props.open
                        )
                          return
                        // A native form or external close already removed the dialog from the
                        // top layer. Reopen it when the controlled model declines the request.
                        if (motion) motion.open()
                        else element.showModal()
                        focusDialog(element)
                      })
                    },
                    onKeydown: trap,
                    onPointerdown: (event: Event) => {
                      outside = event.target === event.currentTarget
                      // Route gesture contacts to the title before Jolt observes them.
                      // Rejected contacts otherwise interrupt its entrance animation.
                      const inHandle =
                        event.target instanceof Element &&
                        Boolean(event.target.closest('.m-dialog-title'))
                      if (props.interactive && (!inHandle || !props.dismissible || props.loading))
                        event.stopImmediatePropagation()
                    },
                    onClick: (event: Event) => {
                      if (outside && event.target === event.currentTarget) state.request('backdrop')
                      outside = false
                    },
                  },
                  [
                    h(
                      'div',
                      {
                        class: 'm-dialog-panel',
                        tabindex: -1,
                        style: {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          borderRadius: `${radius.lg}px`,
                          fontFamily: fontFamily(typography.body.fontFamily, 'web'),
                          fontSize: `${typography.body.fontSize}px`,
                        },
                      },
                      [
                        h('div', { class: 'm-dialog-body' }, [
                          h(
                            'div',
                            {
                              class: 'm-dialog-symbol',
                              style: {
                                backgroundColor: danger ? colors.elevated : colors.primarySoft,
                              },
                            },
                            [
                              h(MIcon, {
                                name: danger ? 'triangle-alert' : 'circle-check',
                                tone: danger ? 'danger' : 'primary',
                                size: 'lg',
                              }),
                            ],
                          ),
                          h(
                            'h2',
                            {
                              id: titleId,
                              class: 'm-dialog-title',
                              style: {
                                fontFamily: fontFamily(typography.heading.fontFamily, 'web'),
                                fontSize: `${typography.heading.fontSize}px`,
                                fontWeight: typography.heading.fontWeight,
                                lineHeight: typography.heading.lineHeight,
                              },
                            },
                            props.title,
                          ),
                          props.description
                            ? h(
                                'p',
                                {
                                  id: `${titleId}-description`,
                                  class: 'm-dialog-description',
                                  style: {
                                    color: colors.muted,
                                    lineHeight: typography.body.lineHeight,
                                  },
                                },
                                props.description,
                              )
                            : null,
                        ]),
                        h('div', { class: 'm-dialog-actions' }, [
                          h(MButton, {
                            'data-dialog-cancel': '',
                            grow: 1,
                            text: props.cancelLabel,
                            variant: 'secondary',
                            disabled: props.loading,
                            onClick: () => state.request('cancel'),
                          }),
                          h(MButton, {
                            'data-dialog-confirm': '',
                            grow: 1,
                            text: props.confirmLabel,
                            loading: props.loading,
                            disabled: props.loading,
                            loadingText: props.loadingLabel,
                            style: danger
                              ? { backgroundColor: colors.danger, color: colors.surface }
                              : undefined,
                            onClick: state.confirm,
                          }),
                        ]),
                      ],
                    ),
                  ],
                )
              : null,
        },
      )
    }
  },
})
