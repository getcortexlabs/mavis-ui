import { animate, onKeyboard, reducedMotion } from '@rafaelaugusto/jolt'
import { computed } from 'nativescript-vue'
import {
  keyboardViewportOwner,
  useButtonAction,
  useCachedActivity,
} from '@getcortexlabs/mavis-core/vue'
import {
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  registerElement,
  shallowRef,
  watch,
  type ExtractPropTypes,
  type PropType,
  type Ref,
  type VNodeChild,
} from 'nativescript-vue'
import {
  bottomSheet,
  GestureSurface,
  type BottomSheet,
  type SheetChangeCause,
} from '@rafaelaugusto/jolt/bottom-sheet'
import {
  sheetProps,
  useSheetSnaps,
  sheetEmits,
  useMavisTheme,
  type MavisThemeContext,
} from '@getcortexlabs/mavis-core/vue'
import {
  checkSheetName,
  sheetHandleMotion,
  type SheetName,
  type SheetSnap,
  type SheetCloseReason,
} from '@getcortexlabs/mavis-core'
import {
  isAndroid,
  Utils,
  type EventData,
  type ScrollView,
  type TouchGestureEventData,
  type View,
} from '@nativescript/core'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { useLayerHost } from '../layers.js'
import { nativeViewOf } from '../native-view.js'
import { systemBackKey } from '../system-back.js'
import {
  watchBack,
  setModal,
  safeAreaOf,
  contentInsets,
  revealSheetFocus,
} from '../../native/sheet'
import { notifyAccessibilityLayout } from '../../native/accessibility-layout'
import { attachMotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { relateNativeGestures } from '../../native/gesture-relate'

registerElement('MavisSheetPanel', () => GestureSurface, { viewFlags: 4 })

// The handle's Dismiss action stands for the drag, so it reports the same reason.
const closeReasons: Record<SheetChangeCause, SheetCloseReason> = {
  drag: 'swipe',
  accessibility: 'swipe',
  backdrop: 'backdrop',
  back: 'back',
  program: 'program',
}

type SheetState = ExtractPropTypes<typeof sheetProps>
type Element<T extends View = View> = { nativeView: T }

interface Bridge {
  context: MavisThemeContext
  state: SheetState
  content: () => VNodeChild
  provides: Record<PropertyKey, unknown>
  presented: Ref<boolean>
  requestClose(reason: SheetCloseReason): void
  changed(event: 'update:snap', point: SheetSnap): void
  dismissed(reason: SheetCloseReason): void
  reopened(): void
  settled(): void
}

/** Content rendered by the Screen still resolves injections from the sheet's own position. */
function bridgeProvides(source: Record<PropertyKey, unknown>) {
  const seen = new Set<PropertyKey>()
  for (
    let chain: object | null = source;
    chain && chain !== Object.prototype;
    chain = Object.getPrototypeOf(chain)
  ) {
    for (const key of [
      ...Object.getOwnPropertyNames(chain),
      ...Object.getOwnPropertySymbols(chain),
    ]) {
      if (seen.has(key)) continue
      seen.add(key)
      provide(key as string | symbol, (chain as Record<PropertyKey, unknown>)[key])
    }
  }
}

function focusAccessibility(view: View | undefined) {
  if (!view?.isLoaded) return
  if (isAndroid) view.android.performAccessibilityAction(64, null)
  else notifyAccessibilityLayout(view)
}

const SheetLayer = defineComponent({
  name: 'MSheetLayer',
  props: { bridge: { type: Object as PropType<Bridge>, required: true } },
  setup(props) {
    useButtonAction()
    const bridge = props.bridge
    bridgeProvides(bridge.provides)
    provide(keyboardViewportOwner, () => true)
    const { theme } = bridge.context
    const claimSystemBack = inject(systemBackKey, undefined)
    const panel = shallowRef<Element<GestureSurface>>()
    const handle = shallowRef<Element>()
    const scroll = shallowRef<Element<ScrollView>>()
    const backdrop = shallowRef<Element>()
    // The surface covers the window edges; content clears the home indicator and landscape notch.
    const insets = ref({ left: 0, right: 0, bottom: 0 })
    const compactEditor = ref(false)
    let title: View | undefined
    let sheet: BottomSheet | undefined
    function snapTo(point: SheetSnap) {
      if (sheet?.isOpen && sheet.snapPoint !== point) sheet.snapTo(point)
    }
    const snaps = useSheetSnaps(bridge.state, bridge.changed, snapTo)
    let pending: SheetCloseReason | undefined
    let requested = false
    let releaseBack = () => {}
    let releaseClaim = () => {}
    let releaseGesture: (() => void) | undefined
    function connectGesture() {
      const slot = bridge.state.gesture
      const surface = nativeViewOf(panel.value)
      if (
        !slot ||
        !sheet ||
        releaseGesture ||
        !surface?.isLoaded ||
        !nativeViewOf(handle.value)?.isLoaded ||
        !nativeViewOf(scroll.value)?.isLoaded
      )
        return
      if (!(surface.parent as View | undefined)?.getActualSize().height) return
      // The native sheet creates its pan recognizer on the first measured layout.
      // Expose the slot only after that recognizer can accept the photo's relation.
      sheet.remeasure()
      releaseGesture = attachMotionGesture(slot, { gesture: sheet, relate: relateNativeGestures })
    }
    let releaseKeyboard = () => {}
    let keyboardHeight = 0
    let keyboardDuration = 0
    let revealTimer: ReturnType<typeof setTimeout> | undefined
    let bar: View | undefined
    let grip: ReturnType<typeof animate> | undefined
    let held = false
    function hold(next: boolean) {
      if (held === next || !bar?.isLoaded || (next && reducedMotion())) return
      held = next
      const { keyframes, transition } = sheetHandleMotion(theme.value, next)
      grip?.stop()
      grip = animate(bar, keyframes, transition)
    }

    function updateInsets() {
      const host = nativeViewOf(panel.value)?.parent as View | undefined
      if (!host) return
      if (isAndroid && host.android) {
        const windowHeight = Utils.layout.toDeviceIndependentPixels(
          host.android.getRootView().getHeight(),
        )
        const available = windowHeight - keyboardHeight - (host.getLocationInWindow()?.y ?? 0)
        // In a short IME viewport the fixed handle, heading and padding can
        // consume the entire scroll region. Let the heading scroll with the form.
        const compact = keyboardHeight > 0 && available < 160
        compactEditor.value = compact
      }
      const next = contentInsets(host)
      const current = insets.value
      if (
        next.left !== current.left ||
        next.right !== current.right ||
        next.bottom !== current.bottom
      )
        insets.value = next
    }

    function revealCompactEditor() {
      const viewport = nativeViewOf(scroll.value)
      if (compactEditor.value && viewport) revealSheetFocus(viewport)
    }

    function queueFocusReveal() {
      clearTimeout(revealTimer)
      // Jolt and Android finish their automatic scroll during the IME transition.
      if (compactEditor.value) revealTimer = setTimeout(revealCompactEditor, keyboardDuration)
    }

    function dispose() {
      clearTimeout(revealTimer)
      releaseKeyboard()
      releaseKeyboard = () => {}
      keyboardHeight = 0
      compactEditor.value = false
      releaseBack()
      releaseClaim()
      releaseBack = releaseClaim = () => {}
      releaseGesture?.()
      releaseGesture = undefined
      const current = sheet
      sheet = undefined
      current?.dispose()
    }
    function present() {
      const views = {
        panel: nativeViewOf(panel.value),
        handle: nativeViewOf(handle.value),
        scroll: nativeViewOf(scroll.value),
        backdrop: nativeViewOf(backdrop.value),
      }
      if (sheet || !views.panel || !views.handle || !views.scroll || !views.backdrop) return
      const state = bridge.state
      const host = views.panel.parent as View
      updateInsets()
      pending = undefined
      requested = false
      const back = () => {
        if (!sheet?.isOpen) return
        if (!state.dismissible) return
        pending = 'back'
        sheet.dismiss()
      }
      // Core's own navigation honors the cancelled event; a router that owns back asks the claimant first.
      releaseBack = watchBack((event) => {
        if (sheet?.isOpen) event.cancel = true
        back()
      })
      releaseClaim = claimSystemBack?.({ owns: () => Boolean(sheet?.isOpen), back }) ?? (() => {})
      setModal(views.panel, true)
      let opened = false
      sheet = bottomSheet(views.panel, {
        handle: views.handle,
        scrollView: views.scroll,
        backdrop: views.backdrop,
        safeArea: safeAreaOf(host),
        snap: snaps.points.value,
        ...(snaps.points.value.length > 1 && { dragDismiss: 'lowest' as const }),
        dismissible: state.dismissible,
        accessibility: {
          label: checkSheetName(state.title, state.accessibilityLabel),
          dismiss: state.closeLabel,
          expand: state.expandLabel,
          collapse: state.collapseLabel,
          value: state.formatSnap
            ? (point) => (point === null ? undefined : state.formatSnap?.(point))
            : undefined,
        },
        onChange(point, cause) {
          if (point === null) {
            if (!requested) bridge.dismissed(pending ?? closeReasons[cause])
            pending = undefined
            opened = false
            return
          }
          requested = false
          if (cause !== 'program') snaps.changed(point)
          bridge.reopened()
          if (!opened) focusAccessibility(title)
          opened = true
        },
        onDismiss: () => bridge.settled(),
      })
      connectGesture()
      if (isAndroid) {
        releaseKeyboard = onKeyboard((keyboard) => {
          keyboardHeight = keyboard.height
          if (keyboard.duration > 0) keyboardDuration = keyboard.duration
          updateInsets()
          queueFocusReveal()
        })
      }
      sheet.open(state.snap)
    }

    onMounted(() => {
      if (bridge.presented.value) present()
    })
    watch(
      () => bridge.presented.value,
      (presented) => {
        if (presented) present()
      },
      { flush: 'post' },
    )
    watch(
      () => bridge.presented.value,
      (presented) => {
        if (!presented) dispose()
      },
    )
    const state = bridge.state
    watch(
      [
        () => JSON.stringify(snaps.points.value),
        () => state.dismissible,
        () => state.expandLabel,
        () => state.collapseLabel,
        () => state.closeLabel,
        () => state.title,
        () => state.accessibilityLabel,
        () => !!state.formatSnap,
      ],
      () => {
        if (sheet && state.open) {
          dispose()
          present()
        }
      },
      { flush: 'post' },
    )
    watch(
      () => state.snap,
      (point) => {
        if (point !== undefined && state.open) snapTo(point)
      },
      { flush: 'post' },
    )
    watch(
      () => bridge.state.gesture,
      () => {
        releaseGesture?.()
        releaseGesture = undefined
        connectGesture()
      },
    )
    watch(
      () => bridge.state.open,
      (open) => {
        if (!open && sheet) {
          requested = true
          sheet.dismiss()
        }
      },
    )
    onBeforeUnmount(dispose)

    return () => {
      if (!bridge.presented.value) return null
      const state = bridge.state
      const { colors, radius } = theme.value
      const name = checkSheetName(state.title, state.accessibilityLabel)
      const heading = state.title?.trim()
      const header = (inScroll = false) =>
        heading || state.dismissible
          ? h(
              MRow,
              {
                row: 1,
                visibility: inScroll === compactEditor.value ? 'visible' : 'collapse',
                // Android clears editor focus if its ScrollView reaches zero height
                // during IME layout, before Vue can move the heading into the scroller.
                maxHeight: isAndroid && !inScroll ? '50%' : undefined,
                paddingX: 'lg',
                paddingY: 'sm',
                gap: 'sm',
                justify: 'between',
              },
              {
                default: () => [
                  heading
                    ? h(MText, {
                        as: 'h2',
                        variant: 'heading',
                        grow: 1,
                        text: heading,
                        onLoaded: (event: EventData) => {
                          if (!inScroll) title = event.object as View
                        },
                      })
                    : h(MBox, { grow: 1 }),
                  state.dismissible
                    ? h(MButton, {
                        variant: 'ghost',
                        size: 'sm',
                        icon: 'x',
                        shrink: 0,
                        accessibilityLabel: state.closeLabel,
                        onClick: () => bridge.requestClose('button'),
                      })
                    : null,
                ],
              },
            )
          : null
      return [
        h('MavisBox', {
          ref: backdrop,
          backgroundColor: '#000000',
          accessible: false,
          accessibilityHidden: true,
        }),
        h(
          'MavisSheetPanel',
          {
            ref: panel,
            id: state.id,
            accessibilityLabel: name,
            onLayoutChanged: () => {
              updateInsets()
              connectGesture()
            },
            style: {
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              paddingLeft: insets.value.left,
              paddingRight: insets.value.right,
              paddingBottom: insets.value.bottom,
            },
          },
          [
            h('GridLayout', { rows: 'auto,auto,*' }, [
              h(
                'GridLayout',
                {
                  ref: handle,
                  accessibilityLabel: name,
                  row: 0,
                  height: compactEditor.value ? 0 : 24,
                  onTouch: (event: TouchGestureEventData) => {
                    if (event.action === 'down')
                      hold(state.dismissible || snaps.points.value.length > 1)
                    else if (event.action === 'up' || event.action === 'cancel') hold(false)
                  },
                },
                [
                  h('MavisBox', {
                    onLoaded: (event: EventData) => {
                      bar = event.object as View
                    },
                    onUnloaded: () => {
                      grip?.stop()
                      grip = undefined
                      held = false
                      bar = undefined
                    },
                    width: 36,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: colors.border,
                    horizontalAlignment: 'center',
                    verticalAlignment: 'middle',
                  }),
                ],
              ),
              header(),
              // Reserve the handle/header before measuring the viewport. A flex child's
              // initial measurement can otherwise retain the full panel height on Android.
              h('ScrollView', { ref: scroll, row: 2, onLayoutChanged: queueFocusReveal }, [
                h(
                  MColumn,
                  { padding: state.padding, gap: state.gap, align: state.align },
                  { default: () => [bridge.content(), isAndroid ? header(true) : null] },
                ),
              ]),
            ]),
          ],
        ),
      ]
    }
  },
})

const Sheet = defineComponent({
  name: 'MSheet',
  inheritAttrs: false,
  props: sheetProps,
  emits: sheetEmits,
  setup(props, { slots, emit }) {
    const host = useLayerHost('MSheet')
    const active = useCachedActivity()
    checkSheetName(props.title, props.accessibilityLabel)
    // Vue keeps the injection chain on the instance without declaring it in its public types.
    const provides =
      (getCurrentInstance() as { provides?: Record<PropertyKey, unknown> } | null)?.provides ?? {}
    const presented = ref(false)
    let closing: SheetCloseReason | undefined
    const announce = (reason: SheetCloseReason) => {
      closing = reason
      emit('update:open', false)
      emit('close', reason)
    }
    watch(active, (value) => {
      if (!value) {
        presented.value = false
        if (props.open) announce('program')
      }
    })
    const bridge: Bridge = {
      context: useMavisTheme(),
      state: props,
      content: () => slots.default?.(),
      provides,
      presented,
      changed: emit,
      requestClose(reason) {
        if (props.open && !closing) announce(reason)
      },
      dismissed(reason) {
        if (!closing) announce(reason)
      },
      reopened() {
        closing = undefined
        if (!props.open) emit('update:open', true)
      },
      settled() {
        presented.value = false
        closing = undefined
      },
    }
    watch(
      () => props.open,
      (open) => {
        if (open) {
          closing = undefined
          presented.value = true
        } else if (presented.value && !closing) {
          closing = 'program'
          emit('close', 'program')
        }
      },
      { immediate: true },
    )
    onBeforeUnmount(
      host.add({
        component: SheetLayer,
        props: { bridge },
        presented: computed(() => active.value && presented.value),
      }),
    )
    return () => {
      // An unnamed sheet fails where it is declared, not in the Screen's render.
      checkSheetName(props.title, props.accessibilityLabel)
      return null
    }
  },
})

export const MSheet = Sheet as typeof Sheet & {
  new (): InstanceType<typeof Sheet> & { $props: SheetName }
}
