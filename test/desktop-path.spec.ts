import { describe, expect, it } from 'vitest'
import { fitPath, parsePath, pathMarkup, readViewBox } from '../packages/desktop/src/path'

const near = (commands: readonly (readonly (string | number)[])[]) =>
  commands.map((command) =>
    command.map((part) => (typeof part === 'number' ? Math.round(part * 1000) / 1000 : part)),
  )

describe('desktop path data', () => {
  it('reads moves, lines and closes, absolute and relative', () => {
    expect(parsePath('M10 20 L30 40 h5 v-5 H0 V0 z m1,1 2,2')).toEqual([
      ['M', 10, 20],
      ['L', 30, 40],
      ['L', 35, 40],
      ['L', 35, 35],
      ['L', 0, 35],
      ['L', 0, 0],
      ['Z'],
      ['M', 11, 21],
      ['L', 13, 23],
    ])
  })

  it('turns smooth and quadratic curves into cubics', () => {
    expect(parsePath('M0 0 C10 0 20 10 20 20 S30 40 40 40')).toEqual([
      ['M', 0, 0],
      ['C', 10, 0, 20, 10, 20, 20],
      ['C', 20, 30, 30, 40, 40, 40],
    ])
    expect(near(parsePath('M0 0 Q30 30 60 0 T120 0'))).toEqual([
      ['M', 0, 0],
      ['C', 20, 20, 40, 20, 60, 0],
      ['C', 80, -20, 100, -20, 120, 0],
    ])
  })

  it('turns an arc into curves that pass through the circle', () => {
    // Half a circle of radius 10 from the left of the centre to its right, over the top.
    const commands = parsePath('M0 10 A10 10 0 0 1 20 10')
    expect(commands[0]).toEqual(['M', 0, 10])
    expect(commands).toHaveLength(3)
    const [, top] = commands
    expect(near([top!])[0]!.slice(5)).toEqual([10, 0])
    expect(commands.at(-1)!.slice(5)).toEqual([20, 10])
    // The other sweep goes under, and a large arc on a radius too small grows the radius.
    expect(near([parsePath('M0 10 A10 10 0 0 0 20 10')[1]!])[0]!.slice(5)).toEqual([10, 20])
    expect(parsePath('M0 0 a1 1 0 011 1').at(-1)!.slice(5)).toEqual([1, 1])
    expect(parsePath('M0 0 A0 5 0 0 1 4 4')).toEqual([
      ['M', 0, 0],
      ['L', 4, 4],
    ])
  })

  it('refuses data it cannot draw', () => {
    expect(() => parsePath('10 10')).toThrow('must start with a command')
    expect(() => parsePath('M10')).toThrow('missing a number')
    expect(() => parsePath('M0 0 B4 4')).toThrow('cannot draw: B')
  })

  it('fits a view box into a size, keeping proportions unless asked to stretch', () => {
    const square = parsePath('M0 0 L10 10')
    expect(fitPath(square, [0, 0, 10, 10], 40, 20)).toEqual([
      ['M', 10, 0],
      ['L', 30, 20],
    ])
    expect(fitPath(square, [0, 0, 10, 10], 40, 20, true)).toEqual([
      ['M', 0, 0],
      ['L', 40, 20],
    ])
    expect(fitPath(square, undefined, 40, 20)).toEqual(square)
    expect(readViewBox('0 0 100 40')).toEqual([0, 0, 100, 40])
    expect(readViewBox([0, 0, 1, 1])).toEqual([0, 0, 1, 1])
    expect(readViewBox('0 0 100')).toBeUndefined()
    expect(pathMarkup(parsePath('M0 0 L1.23456 2 C1 2 3 4 5 6 Z'))).toBe(
      'M0,0 L1.235,2 C1,2 3,4 5,6 Z',
    )
  })
})
