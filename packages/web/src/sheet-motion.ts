import { createWebRuntime, type WebBottomSheet } from '@rafaelaugusto/jolt/web'
import { attachMotionGesture, type MotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { relateWebGestures } from './gesture-relate.js'
import { bottomSheet } from '@rafaelaugusto/jolt/web/bottom-sheet'

const springDuration = 420

/** Jolt owns snap geometry, keyboard placement, gestures and nested-scroll handoff. */
export function sheetMotion(
  dialog: HTMLDialogElement,
  panel: HTMLElement,
  handle: HTMLElement,
  options: () => { dismissible: boolean; fullscreen: boolean; label: string },
  closed: () => void,
  swiped: () => void,
  gesture: () => MotionGesture | undefined = () => undefined,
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

  let configuration = ''
  let detach = () => {}
  const connect = () => {
    detach()
    const slot = gesture()
    detach =
      slot && sheet
        ? attachMotionGesture(slot, { gesture: sheet, relate: relateWebGestures })
        : () => {}
  }
  const attach = () => {
    const settings = options()
    configuration = JSON.stringify(settings)
    controllerDismissible = settings.dismissible
    const previous = sheet
    sheet = undefined
    previous?.dispose()
    const controller: WebBottomSheet = bottomSheet(runtime, panel, {
      host: dialog,
      handle,
      content,
      scrollView,
      snap: [settings.fullscreen ? '100%' : 'content'],
      safeArea: { top: settings.fullscreen ? 0 : 24 },
      dismissible: settings.dismissible,
      label: settings.label,
      spring: { duration: springDuration, bounce: 0 },
      onDismiss() {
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
        if (open) swiped()
        else finishClose()
      },
    })
    sheet = controller
    dialog.dataset.motion = 'jolt-bottom-sheet'
    connect()
  }
  try {
    attach()
  } catch {
    sheet?.dispose()
    sheet = undefined
    runtime.dispose()
    dialog.dataset.motion = 'static'
  }
  return {
    show() {
      if (disposed) return
      cancelClose()
      open = true
      settledClosed = false
      if (sheet && (sheet.disposed || JSON.stringify(options()) !== configuration)) attach()
      sheet?.open()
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
    regesture() {
      if (!disposed) connect()
    },
    refresh() {
      if (disposed || !sheet || !open) return
      if (JSON.stringify(options()) !== configuration) {
        attach()
        sheet!.open()
      } else sheet.remeasure()
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelClose()
      detach()
      sheet?.dispose()
      runtime.dispose()
      delete dialog.dataset.motion
    },
  }
}
