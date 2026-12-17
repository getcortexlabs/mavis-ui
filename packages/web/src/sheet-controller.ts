import { createWebRuntime, type WebBottomSheet } from '@rafaelaugusto/jolt/web'
import type { SheetSnap } from '@getcortexlabs/mavis-core'
import type { MotionGesture } from '@getcortexlabs/mavis-core/experimental'
import type { bottomSheet } from '@rafaelaugusto/jolt/web/bottom-sheet'

const springDuration = 420

/**
 * Jolt owns snap geometry, keyboard placement, gestures and nested-scroll handoff. The sheet runs
 * on the browser's scrolling where Jolt supports it, except with a gesture slot, whose relations
 * need Jolt's recognizers, and under reduced motion, where pointer releases jump to their stop.
 */
export function controlSheet(
  driver: {
    create: typeof bottomSheet
    connect?: (slot: MotionGesture, sheet: WebBottomSheet) => () => void
  },
  dialog: HTMLDialogElement,
  panel: HTMLElement,
  handle: HTMLElement,
  options: () => {
    dismissible: boolean
    fullscreen: boolean
    label: string
    points?: readonly SheetSnap[]
    format?: (point: SheetSnap) => string
  },
  closed: () => void,
  swiped: (reason: 'swipe' | 'backdrop' | 'escape') => void,
  gesture: () => MotionGesture | undefined = () => undefined,
  snap: () => SheetSnap | undefined = () => undefined,
  change?: (point: SheetSnap) => void,
) {
  const runtime = createWebRuntime(panel.ownerDocument)
  const content = panel.querySelector<HTMLElement>('.m-sheet-content')!
  const scrollView = panel.querySelector<HTMLElement>('.m-sheet-body')!
  let sheet: WebBottomSheet | undefined,
    disposed = false,
    open = true,
    settledClosed = false
  let controllerDismissible = true
  let closing = false
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  const owner = panel.ownerDocument

  function cancelClose() {
    closing = false
    clearTimeout(closeTimer)
    closeTimer = undefined
    owner.removeEventListener('visibilitychange', onVisibilityChange)
  }
  function finishClose() {
    if (!closing) return
    cancelClose()
    closed()
  }
  function onVisibilityChange() {
    if (owner.hidden) finishClose()
  }

  const settings = () => ({
    ...options(),
    execution: !driver.connect
      ? ('scroll' as const)
      : gesture() || runtime.reducedMotion()
        ? ('gestures' as const)
        : ('auto' as const),
  })
  let configuration = ''
  let detach = () => {}
  // Content bounded by the panel keeps its box when it grows, so its children report the change.
  // Remeasuring resizes boxes Jolt observes above them, so it waits for the next frame.
  let frame = 0
  const resized =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          frame ||= requestAnimationFrame(() => {
            frame = 0
            if (open && !closing && sheet && !sheet.disposed) sheet.remeasure()
          })
        })
      : undefined
  const observeChildren = () => {
    if (!resized) return
    resized.disconnect()
    for (const child of Array.from(scrollView.children)) resized.observe(child)
  }
  const children =
    resized && typeof MutationObserver === 'function'
      ? new MutationObserver(observeChildren)
      : undefined
  children?.observe(scrollView, { childList: true })
  observeChildren()
  const connect = () => {
    detach()
    const slot = gesture()
    detach = slot && sheet && driver.connect ? driver.connect(slot, sheet) : () => {}
  }
  const attach = () => {
    const current = settings()
    configuration = JSON.stringify(current)
    controllerDismissible = current.dismissible
    const previous = sheet
    sheet = undefined
    previous?.dispose()
    const controller: WebBottomSheet = driver.create(runtime, panel, {
      host: dialog,
      handle,
      content,
      scrollView,
      snap: current.points ?? [current.fullscreen ? '100%' : 'content'],
      ...(current.points && {
        ...(current.points.length > 1 && { dragDismiss: 'lowest' as const }),
        backdrop: dialog.querySelector<HTMLElement>('.m-sheet-scrim')!,
        backdropOpacity: 0.45,
        accessibility: {
          value: (point) =>
            point === null ? undefined : (options().format?.(point) ?? String(point)),
        },
        onChange(point, cause) {
          if (sheet === controller && open && point !== null && cause !== 'program') change?.(point)
        },
      }),
      safeArea: { top: current.fullscreen ? 0 : 24 },
      dismissible: current.dismissible,
      label: current.label,
      execution: current.execution,
      spring: { duration: springDuration, bounce: 0 },
      onDismiss(cause) {
        if (
          !sheet ||
          sheet !== controller ||
          disposed ||
          sheet.disposed ||
          sheet.isOpen ||
          settledClosed
        )
          return
        settledClosed = true
        if (open) swiped(cause === 'backdrop' ? 'backdrop' : cause === 'back' ? 'escape' : 'swipe')
        else finishClose()
      },
    })
    sheet = controller
    dialog.dataset.motion = 'jolt-bottom-sheet'
    dialog.dataset.execution = controller.execution
    connect()
  }
  function reconfigure() {
    if (disposed || !sheet || !open || JSON.stringify(settings()) === configuration) return false
    attach()
    sheet!.open(snap())
    return true
  }
  try {
    attach()
  } catch {
    sheet?.dispose()
    sheet = undefined
    runtime.dispose()
    dialog.dataset.motion = 'static'
    delete dialog.dataset.execution
  }
  return {
    show(alreadyVisible = false) {
      if (disposed) return
      cancelClose()
      open = true
      settledClosed = false
      if (sheet && (sheet.disposed || JSON.stringify(settings()) !== configuration)) attach()
      if (!sheet) return
      // A late import takes over a visible panel at rest. The dedicated runtime resumes
      // the user's motion preference immediately for subsequent drags and dismissal.
      if (alreadyVisible) runtime.configure({ reducedMotion: 'always' })
      try {
        sheet.open(snap())
      } finally {
        if (alreadyVisible) runtime.configure({ reducedMotion: 'user' })
      }
    },
    hide() {
      if (disposed || !open) return
      open = false
      closing = true
      // A controller retains the dismissibility it was created with.
      if (
        !sheet ||
        sheet.disposed ||
        !controllerDismissible ||
        !options().dismissible ||
        settledClosed ||
        owner.hidden
      ) {
        finishClose()
        return
      }
      // Mavis owns the modal even if Jolt loses the panel or stops receiving frames.
      owner.addEventListener('visibilitychange', onVisibilityChange)
      closeTimer = setTimeout(finishClose, springDuration * 2)
      sheet.dismiss()
    },
    snapTo(point: SheetSnap) {
      if (open && sheet?.isOpen && sheet.snapPoint !== point) sheet.snapTo(point)
    },
    regesture() {
      if (disposed) return
      if (!reconfigure()) connect()
    },
    refresh: reconfigure,
    dispose() {
      if (disposed) return
      disposed = true
      cancelClose()
      detach()
      children?.disconnect()
      resized?.disconnect()
      if (frame) cancelAnimationFrame(frame)
      sheet?.dispose()
      runtime.dispose()
      delete dialog.dataset.motion
      delete dialog.dataset.execution
    },
  }
}
