import type { MavisTheme } from './theme/types.js'

export const progressSizes = { sm: 4, md: 8, lg: 12 } as const
export type ProgressSize = keyof typeof progressSizes
export type ProgressTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger'

export const progressMotion = Object.freeze({
  segment: 0.32,
  duration: 1600,
  squash: 0.5,
  stretch: 1.5,
})

/** The travelling segment's left edge at each wall and midway, as fractions of the track. */
export function progressTravel() {
  const { segment, squash, stretch } = progressMotion
  return {
    middle: (1 - segment * stretch) / 2,
    end: 1 - segment * squash,
    rest: (1 - segment) / 2,
  }
}

/**
 * The busy segment of an indeterminate bar, for a track `width` wide: one endless loop to the far
 * wall and back, squashed at each wall and stretched between them. The segment scales from its
 * leading edge. `rest` keeps it still in the middle of the track, as under reduced motion.
 */
export function progressLoop(width: number) {
  const { duration, squash, stretch } = progressMotion
  const travel = progressTravel()
  const middle = width * travel.middle
  return {
    frames: {
      x: [0, middle, width * travel.end, middle, 0],
      scaleX: [squash, stretch, squash, stretch, squash],
    },
    options: {
      type: 'tween' as const,
      duration,
      ease: ['easeIn', 'easeOut', 'easeIn', 'easeOut'] as const,
      repeat: Infinity,
    },
    rest: { x: width * travel.rest, scaleX: 1 },
  }
}

/** A known value settles like a liquid: quick, slightly elastic, clipped by its track. */
export function progressFollow(theme: Readonly<MavisTheme>) {
  return {
    type: 'spring' as const,
    duration: theme.motion.enterDuration * 3,
    bounce: Math.min(0.3, theme.motion.releaseBounce * 0.7),
  }
}

/** A bounded reading; task ownership and completion stay with the application. */
export function progressState(value: number, max: number) {
  if (!Number.isFinite(max) || max <= 0)
    throw new RangeError('Progress max must be positive and finite')
  if (!Number.isFinite(value)) throw new RangeError('Progress value must be finite')
  const current = Math.min(max, Math.max(0, value))
  const ratio = current / max
  return { value: current, ratio, text: `${Number((ratio * 100).toFixed(1))}%` }
}

export function checkProgressLabels(label: string, indeterminateLabel: string) {
  if (typeof label !== 'string' || !label.trim())
    throw new TypeError('Progress label must be a non-empty string')
  if (typeof indeterminateLabel !== 'string' || !indeterminateLabel.trim())
    throw new TypeError('Progress indeterminateLabel must be a non-empty string')
}
