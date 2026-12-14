import { describe, expect, it } from 'vitest'
import { deckDocument } from '../packages/core/src/vue/deck-graph'
import {
  deckLean,
  deckReturn,
  dialOrder,
  swipeReveal,
  swipeRevealPose,
} from '../packages/core/src/gesture-motion'

describe('gesture motion', () => {
  it('uncovers the side a swipe card travels away from', () => {
    expect(swipeReveal(0, 96, 96)).toEqual({ start: 0, end: 0 })
    expect(swipeReveal(48, 96, 96)).toEqual({ start: 0.5, end: 0 })
    expect(swipeReveal(-200, 96, 96)).toEqual({ start: 0, end: 1 })
    expect(swipeReveal(48, 96, 96, -1)).toEqual({ start: 0, end: 0.5 })
    expect(swipeReveal(48, 0, 96)).toEqual({ start: 0, end: 0 })
    expect(swipeReveal(Number.NaN, 96, 96)).toEqual({ start: 0, end: 0 })
  })

  it('grows a revealed action group from a faint, smaller pose', () => {
    expect(swipeRevealPose(0)).toEqual({ opacity: 0.35, scale: 0.82 })
    expect(swipeRevealPose(1)).toEqual({ opacity: 1, scale: 1 })
    expect(swipeRevealPose(3)).toEqual({ opacity: 1, scale: 1 })
  })

  it('leans a deck card toward its decision and caps the tilt', () => {
    expect(deckLean(0, 90)).toEqual({ rotate: 0, accept: 0, reject: 0 })
    expect(deckLean(45, 90)).toEqual({ rotate: 4, accept: 0.5, reject: 0 })
    expect(deckLean(-90, 90)).toEqual({ rotate: -8, accept: 0, reject: 1 })
    expect(deckLean(900, 90).rotate).toBe(14)
    expect(deckLean(10, 0).accept).toBe(1)
  })

  it('maps the same poses in the shared graph and the prediction session', () => {
    for (const threshold of [45, 90, 180]) {
      const { bindings, events } = deckDocument(threshold, true, 2).interactions.deck
      expect(events).toEqual({ release: { value: 'x', on: 'release' } })
      for (const x of [-340, -120, -35, 0, 12, 85, 270]) {
        const at = (target: string, property: string) => {
          const { input, output } = bindings.find(
            (b) => b.target === target && b.property === property,
          )!.map!
          const i = input.findIndex((stop) => stop >= x)
          if (i < 0) return output[output.length - 1]!
          if (i === 0) return output[0]!
          const t = (x - input[i - 1]!) / (input[i]! - input[i - 1]!)
          return output[i - 1]! + t * (output[i]! - output[i - 1]!)
        }
        const pose = deckLean(x, threshold)
        expect(at('card', 'rotate')).toBeCloseTo(pose.rotate)
        for (const side of ['accept', 'reject'] as const) {
          expect(at(side, 'opacity')).toBeCloseTo(pose[side])
          expect(at(side, 'scale')).toBeCloseTo(0.8 + pose[side] * 0.2)
          expect(at(side, 'rotate')).toBeCloseTo(
            (side === 'accept' ? -10 : 10) * (1 - pose[side] * 0.4),
          )
        }
        const progress = Math.max(pose.accept, pose.reject)
        for (const depth of [1, 2]) {
          expect(at('layer' + depth, 'y')).toBeCloseTo((depth - progress) * 6)
          expect(at('layer' + depth, 'scale')).toBeCloseTo(1 + progress * 0.02 * (3 - depth))
        }
      }
    }
    expect(deckDocument(90, false, 2).interactions.deck.bindings).toEqual([
      { target: 'card', property: 'x', value: 'x' },
    ])
    expect(
      deckDocument(90, true, 0).interactions.deck.bindings.some((entry) =>
        entry.target.startsWith('layer'),
      ),
    ).toBe(false)
  })

  it('returns an undone card through the side it left', () => {
    expect(deckReturn('accept')).toEqual({ x: 340, rotate: 14 })
    expect(deckReturn('reject')).toEqual({ x: -340, rotate: -14 })
    expect(deckReturn(undefined)).toBeUndefined()
  })

  it('lets the speed dial action nearest the trigger arrive first', () => {
    expect([0, 1, 2].map((index) => dialOrder(index, 3, 'up'))).toEqual([2, 1, 0])
    expect([0, 1, 2].map((index) => dialOrder(index, 3, 'down'))).toEqual([0, 1, 2])
    expect(dialOrder(5, 3, 'up')).toBe(0)
  })
})
