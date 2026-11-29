import { Application, type View } from '@nativescript/core'
import { animate, set, onReducedMotion, reducedMotion } from '@rafaelaugusto/jolt'
import { progressMotion, progressTravel } from '@getcortexlabs/mavis-core'

/** The fill is private to Progress; its translation and horizontal scale travel together. */
export function attachProgressMotion(track: View, fill: View, indeterminate: boolean) {
  let motion: ReturnType<typeof animate> | undefined
  let pending: ReturnType<typeof setTimeout> | undefined
  let suspended = Application.suspended
  let disposed = false
  let previous = ''

  function stop() {
    motion?.stop()
    motion = undefined
  }
  function apply() {
    pending = undefined
    if (disposed) return
    const measured = track.getActualSize().width
    const width = Number.isFinite(measured) ? measured : 0
    const reduced = reducedMotion()
    const key = `${indeterminate}/${width}/${reduced}/${suspended}`
    if (key === previous) return
    previous = key
    stop()
    const travel = progressTravel()
    const { squash, stretch } = progressMotion
    if (!indeterminate) {
      set(fill, { x: 0 })
      return
    }
    set(fill, reduced ? { x: width * travel.rest, scaleX: 1 } : { x: 0, scaleX: squash })
    if (!reduced && !suspended && width > 0) {
      const middle = width * travel.middle
      motion = animate(
        fill,
        {
          x: [0, middle, width * travel.end, middle, 0],
          scaleX: [squash, stretch, squash, stretch, squash],
        },
        {
          duration: progressMotion.duration,
          ease: ['easeIn', 'easeOut', 'easeIn', 'easeOut'],
          repeat: Infinity,
        },
      )
    }
  }
  function schedule() {
    if (disposed) return
    clearTimeout(pending)
    // Native styles finish syncing after loaded and after a mode change.
    pending = setTimeout(apply, 0)
  }
  function suspend() {
    suspended = true
    clearTimeout(pending)
    apply()
  }
  function resume() {
    suspended = false
    schedule()
  }
  const offMotion = onReducedMotion(schedule)
  track.on('layoutChanged', schedule)
  Application.on(Application.suspendEvent, suspend)
  Application.on(Application.resumeEvent, resume)
  schedule()
  return {
    update(value: boolean) {
      indeterminate = value
      schedule()
    },
    dispose() {
      if (disposed) return
      disposed = true
      clearTimeout(pending)
      stop()
      set(fill, indeterminate ? { x: 0, scaleX: 1 } : { x: 0 })
      offMotion()
      track.off('layoutChanged', schedule)
      Application.off(Application.suspendEvent, suspend)
      Application.off(Application.resumeEvent, resume)
    },
  }
}
