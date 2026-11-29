import { describe, expect, it } from 'vitest'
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
