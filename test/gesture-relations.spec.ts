import { describe, expect, it, vi } from 'vitest'
import { checkPhotoZoom } from '../packages/core/src/interactive'
import {
  attachMotionDrag,
  attachMotionGesture,
  bindMotionSurface,
  createMotionGesture,
  createMotionSurface,
  relateMotionGestures,
  type MotionGestureRelate,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental'

const playback = () => ({ finished: Promise.resolve(true), stop() {} })

function surface(relate: MotionGestureRelate) {
  const value = createMotionSurface()
  const gestures: object[] = []
  const adapter: MotionSurfaceAdapter = {
    animate: playback,
    set: playback,
    drag() {
      const gesture = { id: gestures.length }
      gestures.push(gesture)
      return {
        gesture,
        relate,
        dragging: false,
        pause() {},
        resume() {},
        cancel() {},
        dispose() {},
      }
    },
  }
  const release = bindMotionSurface(value, adapter)
  return { value, gestures, release }
}

describe('gesture relations', () => {
  it('relates live drags through the renderer and ends with either participant', () => {
    const dispose = vi.fn()
    const relate = vi.fn<MotionGestureRelate>(() => ({ dispose }))
    const outer = surface(relate),
      inner = surface(relate)
    const tray = outer.value.drag({ axis: 'x' })
    const card = inner.value.drag({ axis: 'x' })
    const link = relateMotionGestures([{ gesture: tray, other: card, relation: 'waitFor' }])
    expect(relate).toHaveBeenCalledWith([
      { gesture: outer.gestures[0], other: inner.gestures[0], relation: 'waitFor' },
    ])
    expect(link.disposed).toBe(false)
    card.dispose()
    expect(dispose).toHaveBeenCalledTimes(1)
    expect(link.disposed).toBe(true)
    link.dispose()
    tray.dispose()
    expect(dispose).toHaveBeenCalledTimes(1)
  })

  it('releases with the presentation that owns a drag', () => {
    const dispose = vi.fn()
    const relate: MotionGestureRelate = () => ({ dispose })
    const outer = surface(relate),
      inner = surface(relate)
    const link = relateMotionGestures([
      {
        gesture: outer.value.drag({ axis: 'x' }),
        other: inner.value.drag({ axis: 'x' }),
        relation: 'simultaneous',
      },
    ])
    outer.release()
    expect(dispose).toHaveBeenCalledTimes(1)
    expect(link.disposed).toBe(true)
  })

  it('rejects disposed, foreign, self and malformed relations before calling the renderer', () => {
    const relate = vi.fn<MotionGestureRelate>(() => ({ dispose() {} }))
    const a = surface(relate),
      b = surface(relate),
      c = surface(() => ({ dispose() {} }))
    const one = a.value.drag({ axis: 'x' })
    const two = b.value.drag({ axis: 'y' })
    expect(() => relateMotionGestures([])).toThrow(RangeError)
    expect(() => relateMotionGestures([{ gesture: one, other: one, relation: 'block' }])).toThrow(
      TypeError,
    )
    expect(() =>
      relateMotionGestures([{ gesture: one, other: two, relation: 'first' as never }]),
    ).toThrow(TypeError)
    expect(() =>
      relateMotionGestures([
        { gesture: one, other: c.value.drag({ axis: 'x' }), relation: 'waitFor' },
      ]),
    ).toThrow(/same renderer/)
    expect(() =>
      relateMotionGestures([{ gesture: one, other: {} as never, relation: 'waitFor' }]),
    ).toThrow(TypeError)
    two.dispose()
    expect(() => relateMotionGestures([{ gesture: one, other: two, relation: 'waitFor' }])).toThrow(
      TypeError,
    )
    expect(relate).not.toHaveBeenCalled()
  })

  it('connects component slots once both recognizers mount and reconnects on replacement', () => {
    const disposals: number[] = []
    let id = 0
    const relate = vi.fn<MotionGestureRelate>(() => {
      const own = ++id
      return { dispose: () => disposals.push(own) }
    })
    const sheet = createMotionGesture(),
      photo = createMotionGesture()
    const link = relateMotionGestures([
      { gesture: sheet, other: photo, relation: 'waitFor', otherKind: 'pan' },
      { gesture: photo, other: sheet, relation: 'block', kind: 'pinch' },
    ])
    expect(link.connected).toBe(false)
    const sheetA = {},
      photoA = {}
    const detachSheet = attachMotionGesture(sheet, { gesture: sheetA, relate })
    expect(relate).not.toHaveBeenCalled()
    const detachPhoto = attachMotionGesture(photo, { gesture: photoA, relate })
    expect(link.connected).toBe(true)
    expect(relate).toHaveBeenLastCalledWith([
      { gesture: sheetA, other: photoA, relation: 'waitFor', otherKind: 'pan' },
      { gesture: photoA, other: sheetA, relation: 'block', kind: 'pinch' },
    ])
    const sheetB = {}
    attachMotionGesture(sheet, { gesture: sheetB, relate })
    expect(disposals).toEqual([1])
    expect(relate).toHaveBeenCalledTimes(2)
    expect(relate.mock.calls[1]![0][0]!.gesture).toBe(sheetB)
    detachSheet()
    expect(link.connected).toBe(true)
    expect(sheet.attached).toBe(true)
    detachPhoto()
    expect(link.connected).toBe(false)
    expect(disposals).toEqual([1, 2])
    attachMotionGesture(photo, { gesture: {}, relate })
    expect(link.connected).toBe(true)
    link.dispose()
    expect(disposals).toEqual([1, 2, 3])
    attachMotionGesture(photo, { gesture: {}, relate })
    expect(relate).toHaveBeenCalledTimes(3)
  })

  it('throws invalid setup at once and retries a reconnection that lands during a contact', () => {
    vi.useFakeTimers()
    try {
      const sheet = createMotionGesture(),
        row = createMotionGesture()
      const cyclic: MotionGestureRelate = () => {
        throw new TypeError('Gesture failure requirements must not contain cycles.')
      }
      attachMotionGesture(sheet, { gesture: {}, relate: cyclic })
      attachMotionGesture(row, { gesture: {}, relate: cyclic })
      expect(() =>
        relateMotionGestures([{ gesture: sheet, other: row, relation: 'waitFor' }]),
      ).toThrow(/cycles/)
      expect(() =>
        relateMotionGestures([{ gesture: sheet, other: sheet, relation: 'block' }]),
      ).toThrow(TypeError)
      expect(() =>
        relateMotionGestures([
          { gesture: sheet, other: row, relation: 'block', kind: 'swipe' as never },
        ]),
      ).toThrow(TypeError)

      let busy = true
      const dispose = vi.fn()
      const relate = vi.fn<MotionGestureRelate>(() => {
        if (busy) throw new Error('Declare relationships before contact begins.')
        return { dispose }
      })
      const a = createMotionGesture(),
        b = createMotionGesture()
      attachMotionGesture(a, { gesture: {}, relate })
      const link = relateMotionGestures([{ gesture: a, other: b, relation: 'waitFor' }])
      attachMotionGesture(b, { gesture: {}, relate })
      expect(link.connected).toBe(false)
      busy = false
      vi.advanceTimersByTime(150)
      expect(link.connected).toBe(true)
      link.dispose()
      expect(dispose).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('mixes a live drag with a component slot and ends when the drag is disposed', () => {
    const dispose = vi.fn()
    const relate = vi.fn<MotionGestureRelate>(() => ({ dispose }))
    const tray = surface(relate)
    const drag = tray.value.drag({ axis: 'y' })
    const list = createMotionGesture()
    const link = relateMotionGestures([
      { gesture: drag, other: list, relation: 'waitFor', otherKind: 'longPress' },
    ])
    attachMotionGesture(list, { gesture: {}, relate })
    expect(link.connected).toBe(true)
    drag.dispose()
    expect(link.disposed).toBe(true)
    expect(dispose).toHaveBeenCalledTimes(1)
    expect(() =>
      relateMotionGestures([{ gesture: {} as never, other: list, relation: 'waitFor' }]),
    ).toThrow(/createMotionGesture/)
  })

  it('fills a slot from a component drag and empties it when the drag goes away', () => {
    const relate = vi.fn<MotionGestureRelate>(() => ({ dispose() {} }))
    const owner = surface(relate)
    const slot = createMotionGesture()
    const first = owner.value.drag({ axis: 'x' })
    attachMotionDrag(slot, first)
    expect(slot.attached).toBe(true)
    const second = owner.value.drag({ axis: 'x' })
    const detachSecond = attachMotionDrag(slot, second)
    first.dispose()
    expect(slot.attached).toBe(true)
    detachSecond()
    expect(slot.attached).toBe(false)
    expect(attachMotionDrag(undefined, second)).toBeTypeOf('function')
    second.dispose()
    expect(slot.attached).toBe(false)
  })

  it('accepts photo zoom from 1 to 8 and keeps a zoomed photo away from motion surfaces', () => {
    expect(() => checkPhotoZoom(1, undefined)).not.toThrow()
    expect(() => checkPhotoZoom(8, undefined)).not.toThrow()
    expect(() => checkPhotoZoom(1, {})).not.toThrow()
    for (const zoom of [0.5, 9, Number.NaN])
      expect(() => checkPhotoZoom(zoom, undefined)).toThrow(RangeError)
    expect(() => checkPhotoZoom(3, {})).toThrow(/parent MBox/)
  })
})
