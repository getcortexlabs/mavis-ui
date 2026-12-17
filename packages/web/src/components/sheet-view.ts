import { keyboardViewportOwner } from '@getcortexlabs/mavis-core/vue'
import {
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onDeactivated,
  onActivated,
  onMounted,
  provide,
  ref,
  useId,
  watch,
} from 'vue'
import {
  useButtonAction,
  sheetProps,
  useSheetSnaps,
  sheetEmits,
  useMavisTheme,
  useCachedActivity,
  layoutDirection,
} from '@getcortexlabs/mavis-core/vue'
import {
  checkSheetName,
  sheetHandleMotion,
  resolveSpace,
  type SheetName,
  type SheetCloseReason,
} from '@getcortexlabs/mavis-core'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'

import type { sheetMotion } from '../sheet-motion.js'
import { useConnectedMotion } from '../connected-motion.js'
import { useMotionContext } from '../motion-context.js'
import type { Keyframes, WebRuntime } from '@rafaelaugusto/jolt/web'

type Driver = typeof sheetMotion

export function createSheet(load: () => Driver | Promise<Driver>) {
  const Sheet = defineComponent({
    name: 'MSheet',
    inheritAttrs: false,
    props: sheetProps,
    emits: sheetEmits,
    setup(props, { slots, emit }) {
      useButtonAction()
      const { theme } = useMavisTheme()
      const active = useCachedActivity()
      provide(layoutDirection, 'column')
      provide(keyboardViewportOwner, () => true)
      const titleId = `m-sheet-${useId()}`
      const dialog = ref<HTMLDialogElement>()
      const panel = ref<HTMLElement>()
      const presented = ref(false)
      const shown = ref(false)
      let closing: SheetCloseReason | undefined
      let generation = 0
      let motion: ReturnType<typeof sheetMotion> | undefined
      const snaps = useSheetSnaps(props, emit, (point) => motion?.snapTo(point))
      const handle = ref<HTMLElement>()
      const bar = ref<HTMLElement>()
      let hold: ((held: boolean) => void) | undefined
      useConnectedMotion(bar, useMotionContext(), (runtime, target) => {
        let playback: ReturnType<WebRuntime['animate']> | undefined
        runtime.set(target, { scaleX: 1 })
        const geometry = runtime.observeGeometry(target)
        hold = (held) => {
          if (held && runtime.reducedMotion()) return
          const { keyframes, transition } = sheetHandleMotion(theme.value, held)
          playback = runtime.animate(target, keyframes as Keyframes, transition)
        }
        return () => {
          hold = undefined
          playback?.stop()
          runtime.release(target)
          geometry.dispose()
        }
      })
      function grab(event: PointerEvent) {
        if ((!props.dismissible && snaps.points.value.length === 1) || event.button > 0) return
        hold?.(true)
        const owner = (event.currentTarget as HTMLElement).ownerDocument
        const letGo = () => {
          owner.removeEventListener('pointerup', letGo, true)
          owner.removeEventListener('pointercancel', letGo, true)
          hold?.(false)
        }
        owner.addEventListener('pointerup', letGo, true)
        owner.addEventListener('pointercancel', letGo, true)
      }
      let outside = false
      let attached = true
      let opener: HTMLElement | undefined

      const announce = (reason: SheetCloseReason) => {
        closing = reason
        emit('update:open', false)
        emit('close', reason)
      }
      const request = (reason: SheetCloseReason) => {
        if (!props.open || closing) return
        announce(reason)
        nextTick(() => {
          if (props.open && closing === reason) {
            closing = undefined
            motion?.show()
          }
        })
      }

      const focusable = (element: HTMLElement) =>
        [
          ...element.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
          ),
        ].filter((control) => control.tabIndex >= 0 && !control.closest('[inert]'))
      // Engines differ on which control a modal dialog focuses first; start at the first control,
      // or the panel itself, unless the content asked for focus with `autofocus`.
      function focusInitial(element: HTMLDialogElement) {
        if (typeof document === 'undefined') return
        const active = document.activeElement
        if (active && active !== element && element.contains(active)) return
        const panel = element.querySelector<HTMLElement>('.m-sheet-panel')
        if (panel) panel.tabIndex = -1
        ;(focusable(element)[0] ?? panel)?.focus({ preventScroll: true })
      }
      // A modal dialog makes the page inert, yet Tab can still leave for the browser's own controls.
      function trapTab(event: KeyboardEvent) {
        const element = dialog.value
        if (event.key !== 'Tab' || !element) return
        const controls = focusable(element)
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (!first || !last) return
        const active = document.activeElement
        if (event.shiftKey && (active === first || active === element)) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && active === last) {
          event.preventDefault()
          first.focus()
        }
      }
      // Restore only after native closure; WebKit can retain focus inside the departing panel.
      function restoreFocus(element: HTMLDialogElement, reason: SheetCloseReason) {
        const captured = opener
        opener = undefined
        const owner = element.ownerDocument
        const active = owner.activeElement
        // A route or another dialog may already own focus. Never take it back from them.
        if (
          active &&
          active !== owner.body &&
          active !== captured &&
          active !== element &&
          !element.contains(active)
        )
          return
        const destination = props.returnFocus
        const target =
          destination === undefined
            ? captured
            : typeof destination === 'string'
              ? owner.getElementById(destination)
              : typeof destination === 'function'
                ? destination(reason)
                : undefined
        if (!target || !('isConnected' in target) || !target.isConnected) return
        const control = target as HTMLElement
        if (!owner.defaultView || !(control instanceof owner.defaultView.HTMLElement)) return
        if (
          element.contains(control) ||
          control.closest('[inert], [hidden], [aria-hidden="true"]') ||
          control.matches(':disabled') ||
          !control.getClientRects().length
        )
          return
        control.focus({ preventScroll: true })
      }
      function present() {
        const current = ++generation
        presented.value = true
        if (
          !dialog.value?.open &&
          typeof document !== 'undefined' &&
          document.activeElement instanceof HTMLElement
        )
          opener = document.activeElement
        nextTick(async () => {
          const element = dialog.value
          if (generation !== current || !element) return
          if (typeof element.showModal === 'function' && !element.open) element.showModal()
          focusInitial(element)
          let alreadyVisible = false
          if (!motion) {
            // Keep the normal entrance for a fast import. A slow connection must never strand
            // a user in a transparent modal, or paint a bottom sheet at the top of the page.
            let driver: Driver
            let fallback: ReturnType<typeof setTimeout> | undefined
            const showStatic = () => {
              if (generation !== current || !element.open) return
              element.dataset.motion = 'static'
              shown.value = true
              alreadyVisible = true
            }
            try {
              const request = load()
              if (typeof request === 'function') driver = request
              else {
                element.dataset.motion = 'loading'
                shown.value = true
                fallback = setTimeout(showStatic, 120)
                driver = await request
              }
            } catch {
              showStatic()
              return
            } finally {
              clearTimeout(fallback)
            }
            if (generation !== current || element !== dialog.value || !presented.value) return
            // Release the fallback's positioning before Jolt measures its own host.
            delete element.dataset.motion
            motion = driver(
              element,
              panel.value!,
              handle.value!,
              () => ({
                dismissible: props.dismissible,
                points: props.snapPoints && snaps.points.value,
                format: props.formatSnap,
                fullscreen: props.fullscreen,
                label: checkSheetName(props.title, props.accessibilityLabel),
              }),
              () => {
                if (props.open) return
                motion?.dispose()
                motion = undefined
                if (element.open) element.close()
                presented.value = false
                // Retain the opener until the queued native close event releases modal focus.
              },
              request,
              () => props.gesture,
              () => props.snap,
              snaps.changed,
            )
          }
          shown.value = true
          motion.show(alreadyVisible)
        })
      }
      function leave() {
        generation++
        shown.value = false
        if (motion) motion.hide()
        else {
          dialog.value?.close?.()
          presented.value = false
          // Restoration belongs to the native close event, after inertness is released.
        }
      }
      watch(
        () => [
          props.dismissible,
          props.fullscreen,
          props.title,
          props.accessibilityLabel,
          ...snaps.points.value,
          !!props.snapPoints,
          props.formatSnap,
          props.snap,
        ],
        () => {
          motion?.refresh()
          if (props.snap !== undefined) motion?.snapTo(props.snap)
        },
        { flush: 'post' },
      )
      watch(
        () => props.gesture,
        () => motion?.regesture(),
      )

      watch(
        () => props.open,
        (open) => {
          if (open && active.value) {
            closing = undefined
            present()
          } else if (presented.value) {
            if (!closing) {
              closing = 'program'
              emit('close', 'program')
            }
            leave()
          }
        },
      )
      onActivated(() => {
        attached = true
        if (props.open && !presented.value) present()
      })
      onMounted(() => {
        if (props.open) present()
      })
      onDeactivated(() => {
        attached = false
        generation++
        motion?.dispose()
        motion = undefined
        opener = undefined
        dialog.value?.close?.()
        shown.value = presented.value = false
        if (props.open) announce('program')
      })
      onBeforeUnmount(() => {
        attached = false
        generation++
        motion?.dispose()
        motion = undefined
        opener = undefined
        dialog.value?.close?.()
      })

      return () => {
        const name = checkSheetName(props.title, props.accessibilityLabel)
        const title = props.title?.trim()
        const { colors, radius, space } = theme.value
        const header =
          title || props.dismissible
            ? h(
                MRow,
                { gap: 'sm', justify: 'between' },
                {
                  default: () => [
                    title
                      ? h(MText, {
                          as: 'h2',
                          variant: 'heading',
                          grow: 1,
                          id: titleId,
                          text: title,
                        })
                      : h(MBox, { grow: 1 }),
                    props.dismissible
                      ? h(MButton, {
                          variant: 'ghost',
                          size: 'sm',
                          icon: 'x',
                          shrink: 0,
                          accessibilityLabel: props.closeLabel,
                          onClick: () => request('button'),
                        })
                      : null,
                  ],
                },
              )
            : null
        return h(
          'dialog',
          {
            ref: dialog,
            id: props.id,
            class: [
              'm-sheet',
              {
                'm-sheet-open': shown.value,
                'm-sheet-full': props.fullscreen,
                'm-sheet-stops': !!props.snapPoints,
              },
            ],
            'aria-labelledby': title ? titleId : undefined,
            'aria-label': title ? undefined : name,
            style: {
              '--m-sheet-surface': colors.surface,
              '--m-sheet-radius': `${radius.lg}px`,
              '--m-focus': colors.primary,
              color: colors.text,
              colorScheme: theme.value.appearance,
            },
            onCancel: (event: Event) => {
              // Keep modal ownership until Jolt completes the departure.
              event.preventDefault()
              if (props.dismissible) request('escape')
            },
            onClose: () => {
              // close events are queued: a previous dismissal can arrive after a rapid reopen.
              if (!attached || dialog.value?.open) return
              // Closed by the browser itself: keep the bound state in step.
              if (props.open && !closing) announce('escape')
              generation++
              motion?.dispose()
              motion = undefined
              shown.value = false
              presented.value = false
              const reason = closing ?? 'program'
              closing = undefined
              const element = dialog.value
              if (element) restoreFocus(element, reason)
            },
            onKeydown: trapTab,
            onPointerdown: (event: Event) => {
              outside = event.target === event.currentTarget
            },
            onClick: (event: Event) => {
              if (outside && event.target === event.currentTarget && props.dismissible)
                request('backdrop')
              outside = false
            },
          },
          presented.value
            ? [
                ...(props.snapPoints
                  ? [h('div', { class: 'm-sheet-scrim', 'aria-hidden': 'true' })]
                  : []),
                h(
                  'div',
                  {
                    key: 'panel',
                    class: 'm-sheet-panel',
                    ref: panel,
                  },
                  [
                    h(
                      'div',
                      {
                        class: 'm-sheet-content',
                        style: {
                          padding: `${resolveSpace(theme.value, props.padding ?? 'lg')}px`,
                          gap: `${space.md}px`,
                        },
                      },
                      [
                        h(
                          'div',
                          {
                            ref: handle,
                            class: 'm-sheet-handle',
                            style: {
                              display:
                                props.dismissible || snaps.points.value.length > 1
                                  ? undefined
                                  : 'none',
                            },
                            'aria-description':
                              snaps.points.value.length > 1
                                ? `↑ ${props.expandLabel}, ↓ ${props.collapseLabel}`
                                : undefined,
                            onPointerdown: grab,
                          },
                          [h('span', { ref: bar })],
                        ),
                        header,
                        h(
                          MColumn,
                          { class: 'm-sheet-body', shrink: 1, gap: props.gap, align: props.align },
                          { default: () => slots.default?.() },
                        ),
                      ],
                    ),
                  ],
                ),
              ]
            : undefined,
        )
      }
    },
  })

  return Sheet as typeof Sheet & {
    new (): InstanceType<typeof Sheet> & { $props: SheetName }
  }
}
