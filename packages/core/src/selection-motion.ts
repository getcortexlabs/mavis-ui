import { validateMotion } from './motion.js'
import type { MavisTheme } from './theme/types.js'

export interface SelectionBounds {
  x: number
  width: number
  /** The top of a destination in a control whose choices sit on more than one row. */
  y?: number
}

/**
 * Elastic travel for a marker with a fixed base width. The leading edge reaches the destination
 * first; the trailing edge follows and, where the theme allows bounce, settles from slightly
 * inside it. Each track starts from the marker's current presentation, so an interrupted trip
 * continues from where it is. A destination with a `y` on another row is reached with the
 * leading edge: the marker moves onto that row while it stretches toward the new choice.
 */
export function elasticSelection(
  theme: Readonly<MavisTheme>,
  from: SelectionBounds,
  to: SelectionBounds,
  base = 100,
) {
  const motion = theme.motion
  validateMotion(motion)
  const forward = to.x + to.width / 2 >= from.x + from.width / 2
  const start = Math.min(from.x, to.x)
  const reach = Math.max(from.x + from.width, to.x + to.width) - start
  const inset = Math.min(to.width / 4, motion.enterOffset * motion.releaseBounce * 2)
  return {
    keyframes: {
      x: [null, start, forward ? to.x + inset : to.x, to.x],
      scaleX: [null, reach / base, (to.width - inset) / base, to.width / base],
      ...(to.y === undefined ? {} : { y: [null, to.y, to.y, to.y] }),
    },
    transition: {
      type: 'tween' as const,
      duration: motion.enterDuration * 2.2,
      ease: ['easeOut', 'easeInOut', 'easeOut'] as const,
      times: [0, 0.4, 0.84, 1] as const,
    },
  }
}

/** -1 toward the start, 1 toward the end, 0 when either side is not in the list. */
export function selectionDirection<T>(values: readonly T[], previous: T, next: T): -1 | 0 | 1 {
  const from = values.indexOf(previous)
  const to = values.indexOf(next)
  if (from < 0 || to < 0 || from === to) return 0
  return to > from ? 1 : -1
}

/** A content panel entering from the side its selection travelled to. */
export function directionalArrival(theme: Readonly<MavisTheme>, direction: -1 | 0 | 1) {
  const motion = theme.motion
  validateMotion(motion)
  return {
    keyframes: { opacity: [0, 1], x: [direction * motion.enterOffset * 2, 0] },
    transition: {
      type: 'spring' as const,
      duration: motion.enterDuration * 2,
      bounce: motion.releaseBounce * 0.4,
    },
  }
}
