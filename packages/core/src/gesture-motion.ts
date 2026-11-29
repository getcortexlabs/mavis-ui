import type { SwipeDecision } from './creative-controls.js'

const unit = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0)

/**
 * How far each action group of a swipe row is uncovered by a card at `x`, from 0 (hidden) to 1
 * (fully revealed). `direction` is 1 for left-to-right and -1 for right-to-left.
 */
export function swipeReveal(x: number, startWidth: number, endWidth: number, direction = 1) {
  const travel = (Number.isFinite(x) ? x : 0) * (direction === -1 ? -1 : 1)
  return {
    start: startWidth > 0 ? unit(travel / startWidth) : 0,
    end: endWidth > 0 ? unit(-travel / endWidth) : 0,
  }
}

/** The decorative pose of an action group uncovered by `amount`. */
export function swipeRevealPose(amount: number) {
  const value = unit(amount)
  return { opacity: 0.35 + value * 0.65, scale: 0.82 + value * 0.18 }
}

/**
 * The lean of a swipe card held at `x`. It tilts toward the side it travels to and shows how
 * close it is to a decision: `accept` and `reject` grow from 0 to 1 at the threshold.
 */
export function deckLean(x: number, threshold: number) {
  const distance = Number.isFinite(x) ? x : 0
  const reach = threshold > 0 && Number.isFinite(threshold) ? threshold : 1
  return {
    rotate: Math.max(-14, Math.min(14, (distance / reach) * 8)),
    accept: unit(distance / reach),
    reject: unit(-distance / reach),
  }
}

/** Where a card that comes back after an undo enters from: the side it left through. */
export function deckReturn(decision: SwipeDecision | undefined) {
  if (!decision) return undefined
  const side = decision === 'accept' ? 1 : -1
  return { x: side * 340, rotate: side * 14 }
}

/** Arrival order of speed dial actions: the one nearest the trigger arrives first. */
export function dialOrder(index: number, count: number, direction: 'up' | 'down' | undefined) {
  const last = Math.max(0, count - 1)
  return direction === 'up' ? last - Math.min(index, last) : Math.min(index, last)
}
