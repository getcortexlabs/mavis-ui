/** Theme input shared by recipes and theme validation. */
export function resolvePressScale(scale: number): number {
  if (!Number.isFinite(scale) || scale <= 0 || scale > 1) {
    throw new RangeError('pressScale must be a finite number greater than 0 and at most 1')
  }
  return scale
}

// Recipes describe motion, not input or lifecycle. Adapters own reduced-motion detection:
// native follows Jolt configuration; Web follows prefers-reduced-motion. See guide/motion.
export function pressMotion(value: number | Readonly<MotionTheme>) {
  if (value === null || (typeof value !== 'number' && typeof value !== 'object'))
    throw new RangeError('Press motion needs a valid scale or motion theme')
  const motion = typeof value === 'number' ? { ...defaultMotion, pressScale: value } : value
  validateMotion(motion)
  return {
    composition: 'multiply',
    pressed: [
      { scale: motion.pressScale },
      { type: 'spring', duration: motion.pressDuration, bounce: 0 },
    ],
    released: [
      { scale: 1 },
      { type: 'spring', duration: motion.releaseDuration, bounce: motion.releaseBounce },
    ],
  } as const
}

/** Platform-neutral recipe. The host supplies the target and owns the Jolt playback. */
export function motionRecipe(theme: MavisTheme, name: 'enter' | 'exit') {
  const motion = theme.motion
  validateMotion(motion)
  return name === 'enter'
    ? {
        keyframes: { opacity: [0, 1], y: [motion.enterOffset, 0] },
        transition: { type: 'tween' as const, duration: motion.enterDuration, ease: motion.ease },
      }
    : {
        keyframes: { opacity: [1, 0] },
        transition: { type: 'tween' as const, duration: motion.exitDuration, ease: motion.ease },
      }
}

export const revealMotion = {
  enter: [{ opacity: [0, 1], y: [8, 0] }, { duration: 180 }],
  leave: [{ opacity: 0 }, { duration: 120 }],
} as const

/** Shared interaction timing; components keep semantics and Jolt owns every frame. */
export type ComponentMotion = 'selection' | 'layout' | 'overlay' | 'data' | 'feedback'
export function componentMotion(theme: MavisTheme, kind: ComponentMotion) {
  const motion = theme.motion
  validateMotion(motion)
  const factor = { selection: 1.5, layout: 1.8, overlay: 1, data: 2.4, feedback: 1.2 }[kind]
  return {
    type: kind === 'overlay' || kind === 'data' ? ('tween' as const) : ('spring' as const),
    duration: motion.enterDuration * factor,
    ease: motion.ease,
    bounce: kind === 'feedback' ? Math.min(0.2, motion.releaseBounce) : 0,
  }
}
/**
 * How an item removed from a keyed collection leaves. Jolt keeps a static, inert copy where the
 * item was and plays this exit with the layout transition while the neighbours close in; copies
 * past the pixel budget, and every copy under reduced motion, leave at once. `still` only fades,
 * for lists that never move a target under the pointer.
 */
export type RemovalMotion = 'collection' | 'still'
export function removalMotion(theme: Readonly<MavisTheme>, kind: RemovalMotion = 'collection') {
  const motion = theme.motion
  validateMotion(motion)
  return {
    exit:
      kind === 'still'
        ? { opacity: 0 }
        : { opacity: 0, scale: Math.max(0.5, 1 - (1 - motion.pressScale) * 2) },
    maxSnapshotPixels: removalSnapshotPixels,
  }
}
/** Device pixels the copies of one removal may hold: about one phone screen at 3x. */
export const removalSnapshotPixels = 3_000_000

/**
 * A held item: its lift, the lean it takes as it travels and the spring that brings it back.
 * Both springs follow the release recipe, so a calm theme drags calmly.
 */
export function dragMotion(theme: Readonly<MavisTheme>) {
  const motion = theme.motion
  validateMotion(motion)
  return {
    lift: 1 + ((1 - motion.pressScale) * 2) / 3,
    lean: {
      type: 'spring' as const,
      duration: Math.round(motion.releaseDuration * 0.7),
      bounce: Math.min(0.2, motion.releaseBounce * 0.6),
    },
    settle: {
      type: 'spring' as const,
      duration: Math.round(motion.releaseDuration * 0.62),
      bounce: Math.min(0.12, motion.releaseBounce * 0.35),
    },
  }
}
/**
 * Expressive moments: an arrival, a confirmation, a refusal. Bounce and travel follow the theme,
 * so a calm theme stays calm. Adapters own the target and reduced motion, as for every recipe.
 */
export type MomentMotion = 'pop' | 'arrive' | 'bump' | 'shake' | 'leave' | 'ripple'
export function momentMotion(theme: Readonly<MavisTheme>, kind: MomentMotion) {
  const motion = theme.motion
  validateMotion(motion)
  const bounce = Math.min(0.6, motion.releaseBounce * 1.3)
  const lift = (1 - motion.pressScale) * 5
  switch (kind) {
    case 'pop':
      return {
        keyframes: { scale: [0.4, 1], opacity: [0, 1] },
        transition: { type: 'spring' as const, duration: motion.releaseDuration, bounce },
      }
    case 'arrive':
      return {
        keyframes: { opacity: [0, 1], y: [motion.enterOffset * 1.5, 0], scale: [0.96, 1] },
        transition: {
          type: 'spring' as const,
          duration: motion.enterDuration * 2.4,
          bounce: motion.releaseBounce * 0.6,
        },
      }
    case 'bump':
      return {
        keyframes: { scale: [1, 1 + lift, 1] },
        transition: {
          type: 'tween' as const,
          duration: motion.releaseDuration * 0.8,
          ease: 'easeOut' as const,
        },
      }
    case 'shake': {
      const travel = motion.enterOffset * 0.75
      return {
        keyframes: { x: [0, -travel, travel, -travel * 0.6, travel * 0.6, 0] },
        transition: {
          type: 'tween' as const,
          duration: motion.enterDuration * 2,
          ease: 'easeOut' as const,
        },
      }
    }
    case 'ripple':
      return {
        keyframes: { scale: [1, 1.9], opacity: [0.5, 0] },
        transition: {
          type: 'tween' as const,
          duration: motion.releaseDuration,
          ease: 'easeOut' as const,
        },
      }
    case 'leave':
      return {
        keyframes: { opacity: [1, 0], scale: [1, 0.9] },
        transition: {
          type: 'tween' as const,
          duration: motion.exitDuration,
          ease: motion.ease,
        },
      }
  }
}

/** One cycle of the loading placeholder's pulse, in milliseconds. */
export const skeletonCycle = 1600

/**
 * Decorative loops shared by every renderer. Each is one playback that Jolt repeats until it is
 * stopped; `rest` is the pose while it does not run. The renderer decides when it runs (reduced
 * motion stops it) and when it pauses (a hidden document, a background app, a hidden window).
 */
export function skeletonPulse(delay = 0) {
  return {
    frames: { opacity: [1, 0.45, 1] },
    options: {
      type: 'tween' as const,
      duration: skeletonCycle,
      ease: 'easeInOut' as const,
      repeat: Infinity,
      ...(delay > 0 ? { delay } : {}),
    },
    rest: { opacity: 1 },
  }
}

/** The delay that puts a `wave` placeholder on one clock, so the wave runs down and across. */
export function skeletonWave(position: { x: number; y: number }, now = Date.now()) {
  const distance = position.y * 0.9 + position.x * 0.35
  const phase = (((now - distance) % skeletonCycle) + skeletonCycle) % skeletonCycle
  return (skeletonCycle - phase) % skeletonCycle
}

/** The ring of a pulsing badge grows out of the pill and fades, then waits for the next one. */
export function badgePulse() {
  return {
    frames: { scaleX: [1, 1.35], scaleY: [1, 1.7], opacity: [0.55, 0] },
    options: {
      type: 'tween' as const,
      duration: 1260,
      ease: 'easeOut' as const,
      repeat: Infinity,
      repeatDelay: 540,
    },
    rest: { scaleX: 1, scaleY: 1, opacity: 0 },
  }
}

/**
 * Content replaced in place: a field message, a summary panel, a photo or placeholder, a glyph.
 * The outgoing copy leaves while the incoming one arrives, so the two cross. Adapters own reduced
 * motion: travel and turns settle at once, as for every recipe.
 */
export type ReplacementMotion = 'message' | 'panel' | 'fade' | 'turn'
export function replacementMotion(theme: Readonly<MavisTheme>, kind: ReplacementMotion) {
  const motion = theme.motion
  validateMotion(motion)
  const enter = { type: 'tween' as const, duration: motion.enterDuration, ease: motion.ease }
  const exit = { type: 'tween' as const, duration: motion.exitDuration, ease: motion.ease }
  switch (kind) {
    case 'message':
      return {
        enter: {
          keyframes: { opacity: [0, 1], y: [motion.enterOffset / 2, 0] },
          transition: enter,
        },
        exit: { keyframes: { opacity: 0 }, transition: exit },
        rest: { opacity: 1, y: 0 },
      }
    case 'panel':
      return {
        enter: {
          keyframes: { opacity: [0.65, 1], y: [3, 0] },
          transition: componentMotion(theme as MavisTheme, 'overlay'),
        },
        exit: { keyframes: { opacity: 0, y: 3 }, transition: exit },
        rest: { opacity: 1, y: 0 },
      }
    case 'fade': {
      // Both copies share one curve so they cross halfway.
      const cross = { ...enter, duration: motion.enterDuration * 1.5 }
      return {
        enter: { keyframes: { opacity: [0, 1] }, transition: cross },
        exit: { keyframes: { opacity: 0 }, transition: cross },
        rest: { opacity: 1 },
      }
    }
    case 'turn':
      return {
        enter: {
          keyframes: { opacity: [0, 1], rotate: [-90, 0], scale: [0.5, 1] },
          transition: {
            type: 'spring' as const,
            duration: motion.releaseDuration,
            bounce: Math.min(0.3, motion.releaseBounce),
          },
        },
        exit: {
          keyframes: { opacity: 0, rotate: 90, scale: 0.5 },
          transition: { ...exit, duration: motion.exitDuration * 1.5 },
        },
        rest: { opacity: 1, rotate: 0, scale: 1 },
      }
  }
}

/** Delay for the nth sibling of one arrival. Bounded: a long list never waits for its tail. */
export function momentStagger(theme: Readonly<MavisTheme>, index: number, limit = 6) {
  if (!Number.isFinite(index) || index < 0) return 0
  return Math.min(Math.floor(index), limit) * Math.round(theme.motion.enterDuration / 4)
}

import type { MotionTheme, MavisTheme } from './theme/types.js'

export const defaultMotion: Readonly<MotionTheme> = Object.freeze({
  pressScale: 0.97,
  pressDuration: 200,
  releaseDuration: 450,
  releaseBounce: 0.35,
  enterDuration: 180,
  exitDuration: 120,
  enterOffset: 8,
  ease: 'easeOut',
})

export function validateMotion(motion: Readonly<MotionTheme>) {
  resolvePressScale(motion.pressScale)
  for (const key of [
    'pressDuration',
    'releaseDuration',
    'enterDuration',
    'exitDuration',
    'enterOffset',
  ] as const)
    if (!Number.isFinite(motion[key]) || motion[key] < 0)
      throw new RangeError(`${key} must be a finite nonnegative number`)
  if (
    !Number.isFinite(motion.releaseBounce) ||
    motion.releaseBounce < 0 ||
    motion.releaseBounce > 1
  )
    throw new RangeError('releaseBounce must be between 0 and 1')
  if (!['linear', 'easeIn', 'easeOut', 'easeInOut'].includes(motion.ease))
    throw new RangeError('Unknown motion easing')
}
