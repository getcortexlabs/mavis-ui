import { describe, expect, it } from 'vitest'
import {
  defineTheme,
  directionalArrival,
  elasticSelection,
  mavis,
  selectionDirection,
} from '../packages/core/src/index.js'

const edges = (x: number | null, scale: number | null) => [x!, x! + scale! * 100]

describe('elastic selection travel', () => {
  it('moves the leading edge first and settles the trailing edge from inside the target', () => {
    const forward = elasticSelection(mavis, { x: 0, width: 100 }, { x: 240, width: 80 })
    expect(forward.keyframes.x[0]).toBeNull()
    expect(edges(forward.keyframes.x[1]!, forward.keyframes.scaleX[1]!)).toEqual([0, 320])
    const [left, right] = edges(forward.keyframes.x[2]!, forward.keyframes.scaleX[2]!)
    expect(left).toBeGreaterThan(240)
    expect(right).toBeCloseTo(320)
    expect(edges(forward.keyframes.x[3]!, forward.keyframes.scaleX[3]!)).toEqual([240, 320])
    const back = elasticSelection(mavis, { x: 240, width: 80 }, { x: 0, width: 100 })
    expect(edges(back.keyframes.x[1]!, back.keyframes.scaleX[1]!)).toEqual([0, 320])
    const settle = edges(back.keyframes.x[2]!, back.keyframes.scaleX[2]!)
    expect(settle[0]).toBe(0)
    expect(settle[1]).toBeLessThan(100)
    expect(edges(back.keyframes.x[3]!, back.keyframes.scaleX[3]!)).toEqual([0, 100])
    expect(forward.transition.times).toHaveLength(forward.keyframes.x.length)
    expect(forward.transition.ease).toHaveLength(forward.keyframes.x.length - 1)
  })
  it('moves to another row with the leading edge and keeps the row through the settle', () => {
    const rows = elasticSelection(mavis, { x: 0, width: 100 }, { x: 0, y: 52, width: 100 })
    expect(rows.keyframes.y).toEqual([null, 52, 52, 52])
    expect(
      elasticSelection(mavis, { x: 0, width: 100 }, { x: 240, width: 80 }).keyframes,
    ).not.toHaveProperty('y')
  })
  it('follows the theme: no bounce means no inward settle, and a narrow target caps it', () => {
    const calm = defineTheme({ ...mavis, motion: { ...mavis.motion, releaseBounce: 0 } })
    const travel = elasticSelection(calm, { x: 0, width: 100 }, { x: 200, width: 100 })
    expect(travel.keyframes.x[2]).toBe(200)
    expect(travel.keyframes.scaleX[2]).toBe(1)
    const narrow = elasticSelection(mavis, { x: 0, width: 100 }, { x: 200, width: 8 })
    expect(narrow.keyframes.scaleX[2]! * 100).toBeCloseTo(6)
    expect(travel.transition.duration).toBe(calm.motion.enterDuration * 2.2)
  })
})

describe('directional arrival', () => {
  it('reads direction from list order and ignores values outside the list', () => {
    expect(selectionDirection(['a', 'b', 'c'], 'a', 'c')).toBe(1)
    expect(selectionDirection(['a', 'b', 'c'], 'c', 'b')).toBe(-1)
    expect(selectionDirection([0, '0'], 0, '0')).toBe(1)
    expect(selectionDirection(['a', 'b'], 'a', 'a')).toBe(0)
    expect(selectionDirection(['a', 'b'], null as unknown as string, 'a')).toBe(0)
  })
  it('enters from the side of travel and stays in place without a direction', () => {
    expect(directionalArrival(mavis, 1).keyframes.x).toEqual([16, 0])
    expect(directionalArrival(mavis, -1).keyframes.x).toEqual([-16, 0])
    expect(directionalArrival(mavis, 0).keyframes.x).toEqual([0, 0])
    expect(directionalArrival(mavis, 1).keyframes.opacity).toEqual([0, 1])
  })
})
