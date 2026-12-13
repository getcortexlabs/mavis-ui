import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sheetMotion } from '../packages/web/src/sheet-motion.js'

const { bottomSheet } = vi.hoisted(() => ({ bottomSheet: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/web', () => ({
  createWebRuntime: () => ({ dispose: vi.fn() }),
}))
vi.mock('@rafaelaugusto/jolt/web/bottom-sheet', () => ({ bottomSheet }))

function fixture(dismissible = true) {
  const settings = { dismissible, fullscreen: false, label: 'Sheet' }
  const ownerDocument = Object.assign(new EventTarget(), { hidden: false })
  const dialog = { dataset: {} } as HTMLDialogElement
  const panel = { ownerDocument, querySelector: () => ({}) } as unknown as HTMLElement
  const closed = vi.fn()
  const swiped = vi.fn()
  const controller = (onDismiss: () => void) => ({
    disposed: false,
    isOpen: true,
    dismiss: vi.fn(),
    open() {
      this.isOpen = true
    },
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
    const sheet = controller(options.onDismiss)
    controllers.push(sheet)
    return sheet
  })
  const motion = sheetMotion(dialog, panel, panel, () => settings, closed, swiped)
  motion.show()
  return { motion, sheet: controllers[0]!, controllers, settings, closed, swiped, ownerDocument }
}

describe('Web sheet presentation ownership', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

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
