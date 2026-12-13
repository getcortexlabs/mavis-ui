import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMotionGesture, type MotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { sheetMotion } from '../packages/web/src/sheet-motion.js'

const { bottomSheet, reduced } = vi.hoisted(() => ({
  bottomSheet: vi.fn(),
  reduced: { value: false },
}))
vi.mock('@rafaelaugusto/jolt/web', () => ({
  createWebRuntime: () => ({ dispose: vi.fn(), reducedMotion: () => reduced.value }),
}))
vi.mock('@rafaelaugusto/jolt/web/bottom-sheet', () => ({ bottomSheet }))

function fixture(dismissible = true, slot?: { gesture?: MotionGesture }) {
  const settings = { dismissible, fullscreen: false, label: 'Sheet' }
  const ownerDocument = Object.assign(new EventTarget(), { hidden: false })
  const dialog = { dataset: {} } as HTMLDialogElement
  const panel = { ownerDocument, querySelector: () => ({}) } as unknown as HTMLElement
  const closed = vi.fn()
  const swiped = vi.fn()
  const controller = (
    onDismiss: () => void,
    requested: 'auto' | 'scroll' | 'gestures' = 'gestures',
  ) => ({
    requested,
    execution: requested === 'gestures' ? 'gestures' : 'scroll',
    disposed: false,
    isOpen: true,
    dismiss: vi.fn(),
    open: vi.fn(function (this: { isOpen: boolean }) {
      this.isOpen = true
    }),
    dispose() {
      this.disposed = true
    },
    settle() {
      this.isOpen = false
      onDismiss()
    },
    onDismiss,
  })
  const controllers: ReturnType<typeof controller>[] = []
  bottomSheet.mockImplementation((_runtime, _panel, options) => {
    const sheet = controller(options.onDismiss, options.execution)
    controllers.push(sheet)
    return sheet
  })
  const motion = sheetMotion(
    dialog,
    panel,
    panel,
    () => settings,
    closed,
    swiped,
    () => slot?.gesture,
  )
  motion.show()
  return {
    motion,
    dialog,
    sheet: controllers[0]!,
    controllers,
    settings,
    closed,
    swiped,
    ownerDocument,
  }
}

describe('Web sheet presentation ownership', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    reduced.value = false
  })

  it('releases the modal when its attached controller still disallows dismissal', () => {
    const { motion, settings, sheet, closed } = fixture(false)
    settings.dismissible = true
    motion.hide()
    expect(closed).toHaveBeenCalledOnce()
    expect(sheet.dismiss).not.toHaveBeenCalled()
  })

  it('releases an already disposed controller immediately', () => {
    const { motion, sheet, closed } = fixture()
    sheet.dispose()
    motion.hide()
    expect(closed).toHaveBeenCalledOnce()
    expect(sheet.dismiss).not.toHaveBeenCalled()
  })

  it('bounds an interrupted exit and ignores a late settlement and repeated hide', () => {
    const { motion, sheet, closed, swiped } = fixture()
    motion.hide()
    motion.hide()
    expect(closed).not.toHaveBeenCalled()
    vi.advanceTimersByTime(840)
    expect(closed).toHaveBeenCalledOnce()
    sheet.settle()
    expect(sheet.dismiss).toHaveBeenCalledOnce()
    expect(closed).toHaveBeenCalledOnce()
    expect(swiped).not.toHaveBeenCalled()
  })

  it('cancels the fallback when dismissal settles synchronously', () => {
    const { motion, sheet, closed } = fixture()
    sheet.dismiss.mockImplementation(() => sheet.settle())
    motion.hide()
    expect(closed).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps a reopened sheet active when the old exit would have settled', () => {
    const { motion, sheet, closed, swiped } = fixture()
    motion.hide()
    motion.show()
    sheet.onDismiss()
    vi.runAllTimers()
    expect(closed).not.toHaveBeenCalled()
    expect(swiped).not.toHaveBeenCalled()
    sheet.settle()
    expect(swiped).toHaveBeenCalledOnce()
    motion.hide()
    expect(closed).toHaveBeenCalledOnce()
  })

  it('ignores dismissal from a replaced controller', () => {
    const { motion, settings, sheet, controllers, swiped } = fixture()
    settings.fullscreen = true
    motion.refresh()
    expect(controllers).toHaveLength(2)
    sheet.settle()
    expect(swiped).not.toHaveBeenCalled()
    controllers[1]!.settle()
    expect(swiped).toHaveBeenCalledOnce()
  })

  it('releases a pending exit when the page is hidden', () => {
    const { motion, ownerDocument, closed } = fixture()
    motion.hide()
    ownerDocument.hidden = true
    ownerDocument.dispatchEvent(new Event('visibilitychange'))
    expect(closed).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('forgets the pending exit on disposal', () => {
    const { motion, sheet, ownerDocument, closed, swiped } = fixture()
    motion.hide()
    motion.dispose()
    ownerDocument.hidden = true
    ownerDocument.dispatchEvent(new Event('visibilitychange'))
    sheet.settle()
    vi.runAllTimers()
    expect(closed).not.toHaveBeenCalled()
    expect(swiped).not.toHaveBeenCalled()
  })
})

describe('Web sheet execution', () => {
  afterEach(() => {
    reduced.value = false
  })

  it('lets Jolt choose native scrolling for a sheet without a gesture slot', () => {
    const { sheet, dialog } = fixture()
    expect(sheet.requested).toBe('auto')
    expect(dialog.dataset.execution).toBe('scroll')
  })

  it('keeps pointer gestures for a gesture slot and under reduced motion', () => {
    expect(fixture(true, { gesture: createMotionGesture() }).sheet.requested).toBe('gestures')
    reduced.value = true
    const { sheet, dialog } = fixture()
    expect(sheet.requested).toBe('gestures')
    expect(dialog.dataset.execution).toBe('gestures')
  })

  it('moves an open sheet to pointer gestures when a gesture slot arrives, and back', () => {
    const slot: { gesture?: MotionGesture } = {}
    const { motion, controllers } = fixture(true, slot)
    const gesture = (slot.gesture = createMotionGesture())
    motion.regesture()
    expect(controllers.map((sheet) => sheet.requested)).toEqual(['auto', 'gestures'])
    expect(controllers[0]!.disposed).toBe(true)
    expect(controllers[1]!.open).toHaveBeenCalledOnce()
    expect(gesture.attached).toBe(true)
    slot.gesture = createMotionGesture()
    motion.regesture()
    expect(controllers).toHaveLength(2)
    expect(gesture.attached).toBe(false)
    expect(slot.gesture.attached).toBe(true)
    slot.gesture = undefined
    motion.regesture()
    expect(controllers.map((sheet) => sheet.requested)).toEqual(['auto', 'gestures', 'auto'])
  })

  it('applies a new execution to a closing sheet when it is shown again', () => {
    const slot: { gesture?: MotionGesture } = {}
    const { motion, controllers } = fixture(true, slot)
    motion.hide()
    slot.gesture = createMotionGesture()
    motion.regesture()
    expect(controllers).toHaveLength(1)
    motion.show()
    expect(controllers.map((sheet) => sheet.requested)).toEqual(['auto', 'gestures'])
    expect(slot.gesture.attached).toBe(true)
  })

  it('remeasures an open sheet when content inside its body resizes or arrives', () => {
    const observed: Element[] = []
    let resize = () => {}
    let mutate = () => {}
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const nextFrame = () => frames.splice(0).forEach((callback) => callback(0))
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback
        }
        observe(element: Element) {
          observed.push(element)
        }
        disconnect() {
          observed.length = 0
        }
      },
    )
    vi.stubGlobal(
      'MutationObserver',
      class {
        constructor(callback: () => void) {
          mutate = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    const first = {} as Element
    const later = {} as Element
    const body = { children: [first] }
    const panel = {
      ownerDocument: Object.assign(new EventTarget(), { hidden: false }),
      querySelector: (selector: string) => (selector === '.m-sheet-body' ? body : {}),
    } as unknown as HTMLElement
    const remeasure = vi.fn()
    bottomSheet.mockImplementation(() => ({
      execution: 'scroll',
      disposed: false,
      isOpen: true,
      open: vi.fn(),
      dismiss: vi.fn(),
      dispose: vi.fn(),
      remeasure,
    }))
    const motion = sheetMotion(
      { dataset: {} } as HTMLDialogElement,
      panel,
      panel,
      () => ({ dismissible: true, fullscreen: false, label: 'Sheet' }),
      vi.fn(),
      vi.fn(),
    )
    motion.show()
    expect(observed).toEqual([first])
    resize()
    resize()
    expect(remeasure).not.toHaveBeenCalled()
    nextFrame()
    expect(remeasure).toHaveBeenCalledTimes(1)
    body.children = [first, later]
    mutate()
    expect(observed).toEqual([first, later])
    motion.hide()
    resize()
    nextFrame()
    expect(remeasure).toHaveBeenCalledTimes(1)
    motion.dispose()
    expect(observed).toEqual([])
    vi.unstubAllGlobals()
  })
})
