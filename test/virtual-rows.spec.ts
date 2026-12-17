import { describe, expect, it } from 'vitest'
import {
  fixedAlignment,
  virtualAlignment,
  virtualRowHeight,
  VirtualRows,
} from '../packages/core/src/virtual-rows.js'

const keys = (count: number, prefix = 'k') =>
  Array.from({ length: count }, (_, i) => `${prefix}${i}`)
/** Row i is 40 + (i % 5) * 20 tall: 40, 60, 80, 100, 120. */
const height = (index: number) => 40 + (index % 5) * 20

function measuredAll(model: VirtualRows, ids: readonly string[]) {
  ids.forEach((key, index) => model.measure(key, height(index)))
}

describe('measured virtual rows', () => {
  it('matches a linear scan through fractional measurements, zero heights and reordering', () => {
    const model = new VirtualRows(23.25)
    const ids = keys(137)
    const heights = new Map<string, number>()
    model.setKeys(ids)
    for (let i = 0; i < 400; i++) {
      const key = ids[(i * 29) % ids.length]!
      if (i % 11 === 0) {
        model.invalidate(key)
        heights.delete(key)
      } else {
        const height = i % 5 === 0 ? 0 : (i % 73) + 0.125
        model.measure(key, height)
        heights.set(key, height)
      }
      if (i % 37 === 0) model.setKeys(ids.reverse())
      const starts = [0]
      for (const id of ids) starts.push(starts.at(-1)! + (heights.get(id) ?? model.estimate))
      const row = (i * 31) % ids.length
      expect(model.top(row)).toBe(starts[row])
      expect(model.totalHeight).toBe(starts.at(-1))
      for (const at of [starts[row]!, starts[row]! - 0.125, starts.at(-1)!]) {
        const expected = starts.slice(0, -1).findLastIndex((top) => top <= at)
        expect(model.indexAt(at)).toBe(Math.max(0, expected))
      }
    }
  })

  it('lays out estimates, then measured heights, by binary search over 10,000 rows', () => {
    const model = new VirtualRows(56)
    model.setKeys(keys(10_000))
    expect(model.totalHeight).toBe(560_000)
    expect(model.indexAt(56 * 5000 + 1)).toBe(5000)
    expect(model.range(300, 56 * 5000, 2)).toEqual({ start: 4998, end: 5008, totalHeight: 560_000 })
    model.measure('k0', 100)
    expect(model.top(1)).toBe(100)
    expect(model.totalHeight).toBe(560_044)
    expect(model.cached).toBe(1)
    // The window stays bounded by the viewport plus overscan whatever the heights are.
    measuredAll(model, keys(10_000))
    for (const offset of [0, 12_345, 400_000, model.totalHeight]) {
      const { start, end } = model.range(320, model.clamp(offset, 320), 3)
      expect(end - start).toBeLessThanOrEqual(Math.ceil(320 / 40) + 1 + 6)
    }
  })

  it('keeps the first visible key and its intra-row offset through inserts, moves and filters', () => {
    const ids = keys(200)
    const model = new VirtualRows(70)
    model.setKeys(ids)
    measuredAll(model, ids)
    const offset = model.top(50) + 17
    const restore = (next: string[]) => {
      const anchor = model.anchor(offset, 300)
      model.setKeys(next)
      return model.restore(anchor, ids, 300)
    }
    expect(model.anchor(offset, 300)!.rows[0]).toEqual({ key: 'k50', delta: -17 })
    const prepended = ['new', ...ids]
    expect(restore(prepended)).toBe(model.top(51) + 17)
    model.setKeys(ids)
    const reversed = [...ids].reverse()
    expect(restore(reversed)).toBe(model.top(149) + 17)
    model.setKeys(ids)
    const even = ids.filter((_, index) => index % 2 === 0)
    expect(restore(even)).toBe(model.top(25) + 17)
  })

  it('moves a surviving visible row into the place of a removed anchor, then falls back in order', () => {
    const ids = keys(100)
    const model = new VirtualRows(50)
    model.setKeys(ids)
    const offset = model.top(10) + 20
    // k10 is removed: k11 was visible 30 below the top of the viewport and stays there.
    let anchor = model.anchor(offset, 200)
    model.setKeys(ids.filter((key) => key !== 'k10'))
    expect(model.restore(anchor, ids, 200)).toBe(model.top(model.indexOf('k11')) - 30)
    // Every visible row is gone: the next surviving row of the old order goes to the top.
    model.setKeys(ids)
    anchor = model.anchor(offset, 200)
    const visible = new Set(anchor!.rows.map((row) => row.key))
    model.setKeys(ids.filter((key) => !visible.has(key)))
    expect(model.restore(anchor, ids, 200)).toBe(model.top(model.indexOf('k15')))
    // Nothing after it survives: the closest row before it.
    model.setKeys(ids)
    anchor = model.anchor(model.top(95), 200)
    model.setKeys(ids.slice(0, 90))
    expect(model.restore(anchor, ids, 200)).toBe(model.clamp(model.top(89), 200))
    model.setKeys([])
    expect(model.restore(anchor, ids, 200)).toBe(0)
  })

  it('keeps item identities across a keys-only reorder without retaining removed items', () => {
    const rows = new VirtualRows(40)
    const a = {},
      b = {}
    rows.setKeys(['a', 'b'], [a, b])
    rows.measure('a', 100)
    rows.measure('b', 80)
    rows.setKeys(['b', 'a'])
    rows.setKeys(['b', 'a'], [b, {}])
    expect(rows.measured('a')).toBe(false)
    expect(rows.heightAt(0)).toBe(80)
    expect(JSON.parse(JSON.stringify(rows))).toEqual({ estimate: 40, shift: 0 })
  })
  it('forgets removed keys and changed contents, keeping rows that are on screen', () => {
    const items = Array.from({ length: 10 }, (_, index) => ({ id: index }))
    const ids = keys(10)
    const model = new VirtualRows(50)
    model.setKeys(ids, items)
    measuredAll(model, ids)
    expect(model.cached).toBe(10)
    model.setKeys(ids.slice(2), items.slice(2))
    expect(model.cached).toBe(8)
    expect(model.measured('k0')).toBe(false)
    const changed = items
      .slice(2)
      .map((item) => (item.id === 4 || item.id === 5 ? { ...item } : item))
    model.setKeys(ids.slice(2), changed, (key) => key === 'k5')
    expect(model.measured('k4')).toBe(false)
    expect(model.measured('k5')).toBe(true)
    expect(model.cached).toBe(7)
    model.invalidate('k6')
    expect(model.heightAt(model.indexOf('k6'))).toBe(50)
    model.invalidate()
    expect(model.cached).toBe(0)
    expect(model.totalHeight).toBe(8 * 50)
  })

  it('aligns a row at the start, centre or end and clamps at the edges', () => {
    const ids = keys(30)
    const model = new VirtualRows(40)
    model.setKeys(ids)
    measuredAll(model, ids)
    const index = 12
    expect(model.align(index, 'start', 200)).toBe(model.top(index))
    expect(model.align(index, 'end', 200)).toBe(model.top(index) + height(index) - 200)
    expect(model.align(index, 'center', 200)).toBe(model.top(index) + (height(index) - 200) / 2)
    expect(model.align(0, 'end', 200)).toBe(0)
    expect(model.align(29, 'start', 200)).toBe(model.totalHeight - 200)
    expect(fixedAlignment(10, 100, 40, 200, 'end')).toBe(10 * 40 + 40 - 200)
    expect(fixedAlignment(99, 100, 40, 200, 'start')).toBe(100 * 40 - 200)
    expect(virtualAlignment(undefined)).toBe('start')
    expect(() => virtualAlignment({ align: 'middle' as 'center' })).toThrow(/align/)
  })

  it('validates the measured mode before any layout', () => {
    expect(virtualRowHeight('auto', 64)).toBe(64)
    expect(virtualRowHeight(48, undefined)).toBe(48)
    expect(() => virtualRowHeight('auto', undefined)).toThrow(/estimatedRowHeight/)
    expect(() => virtualRowHeight('fit' as 'auto', 10)).toThrow(/auto/)
    expect(() => virtualRowHeight(0, undefined)).toThrow(/positive/)
    expect(() => new VirtualRows(0)).toThrow(/estimatedRowHeight/)
    const model = new VirtualRows(30)
    model.setKeys(keys(3))
    expect(model.measure('missing', 10)).toBe(false)
    expect(model.measure('k1', Number.NaN)).toBe(false)
    expect(() => model.range(0, 0, 0)).toThrow(RangeError)
  })
})
