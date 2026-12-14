/** Opt in to measured rows on the Web. Heights are CSS pixels, overscan counts rows. */
export interface CollectionWindowOptions {
  height: number
  estimatedRowHeight?: number
  overscan?: number
}

/** A fixed height in CSS px / DIP, or rows that take the height of their content. */
export type VirtualRowHeight = number | 'auto'
export type VirtualAlign = 'start' | 'center' | 'end'
export interface VirtualScrollOptions {
  /** Where the row lands in the viewport. */
  align?: VirtualAlign
}

/** The rows that were on screen before a change, by key, and where each one stood. */
export interface VirtualAnchor {
  index: number
  rows: readonly { key: string; delta: number }[]
}

const tolerance = 0.01

export function virtualRowHeight(rowHeight: VirtualRowHeight, estimate: number | undefined) {
  if (rowHeight === 'auto') {
    if (estimate === undefined || !Number.isFinite(estimate) || estimate <= 0)
      throw new RangeError('Measured virtual lists require a positive estimatedRowHeight.')
    return estimate
  }
  if (typeof rowHeight !== 'number' || !Number.isFinite(rowHeight) || rowHeight <= 0)
    throw new RangeError('rowHeight must be a positive number or auto.')
  return rowHeight
}

export function virtualAlignment(options: VirtualScrollOptions | undefined): VirtualAlign {
  const align = options?.align ?? 'start'
  if (align !== 'start' && align !== 'center' && align !== 'end')
    throw new RangeError('align must be start, center or end.')
  return align
}

// The NativeScript adapter Babel preset supports private fields but not private methods.
function addRowDelta(sums: Float64Array, index: number, delta: number) {
  for (let i = index + 1; i < sums.length; i += i & -i) sums[i] = sums[i]! + delta
}

function rebuildRowSums(sums: Float64Array, rows: VirtualRows) {
  // A change of order already visits all keys. Rebuild in a single linear pass.
  sums.fill(0)
  for (let i = 1; i < sums.length; i++) {
    sums[i] = sums[i]! + rows.heightAt(i - 1)
    const parent = i + (i & -i)
    if (parent < sums.length) sums[parent] = sums[parent]! + sums[i]!
  }
}

/**
 * Row geometry for a list whose rows take the height of their content. Heights are kept by
 * stable key, so they follow a row through inserts, moves and filters; a key that leaves the
 * data is forgotten, and a row not measured yet counts as the estimate.
 *
 * Positions are logical: they start at 0 for the first row. A renderer whose user is scrolling
 * keeps the anchor still by drawing every row `shift` further down instead of writing the
 * scroll position, and folds the shift back into the scroll position once scrolling rests.
 */
export class VirtualRows {
  readonly estimate: number
  #keys: string[] = []
  #index = new Map<string, number>()
  #heights = new Map<string, number>()
  #contents = new Map<string, unknown>()
  // A one-based Fenwick tree stores sums of adjacent row heights. One resize
  // updates only its ancestors, even at the start of a long unmeasured feed.
  #sums = new Float64Array(1)
  /** How far below its logical position every row is drawn while the user scrolls. */
  shift = 0

  constructor(estimate: number) {
    if (!Number.isFinite(estimate) || estimate <= 0)
      throw new RangeError('Measured virtual lists require a positive estimatedRowHeight.')
    this.estimate = estimate
  }

  get count() {
    return this.#keys.length
  }
  /** How many heights are remembered: never more than the rows in the data. */
  get cached() {
    return this.#heights.size
  }
  keyAt(index: number): string | undefined {
    return this.#keys[index]
  }
  indexOf(key: string) {
    return this.#index.get(key) ?? -1
  }
  measured(key: string) {
    return this.#heights.has(key)
  }

  /**
   * Takes the new order. Keys that left are forgotten; a key whose item changed loses its
   * height unless `keep` says its row is on screen, where it is measured again anyway.
   */
  setKeys(keys: readonly string[], contents?: readonly unknown[], keep?: (key: string) => boolean) {
    const index = new Map<string, number>()
    keys.forEach((key, position) => index.set(key, position))
    for (const key of this.#heights.keys()) if (!index.has(key)) this.#heights.delete(key)
    for (const key of this.#contents.keys()) if (!index.has(key)) this.#contents.delete(key)
    if (contents)
      keys.forEach((key, position) => {
        const content = contents[position]
        if (this.#contents.has(key) && this.#contents.get(key) !== content && !keep?.(key))
          this.#heights.delete(key)
        this.#contents.set(key, content)
      })
    this.#keys = [...keys]
    this.#index = index
    if (this.#sums.length !== keys.length + 1) this.#sums = new Float64Array(keys.length + 1)
    rebuildRowSums(this.#sums, this)
  }

  /** Records the height a row took. Returns whether the geometry changed. */
  measure(key: string, height: number): boolean {
    const position = this.#index.get(key)
    if (position === undefined || !Number.isFinite(height) || height < 0) return false
    const previous = this.#heights.get(key) ?? this.estimate
    this.#heights.set(key, height)
    if (height !== previous) addRowDelta(this.#sums, position, height - previous)
    return Math.abs(previous - height) > tolerance
  }

  /** Forgets one row's height, or every height when the width or the text size changed. */
  invalidate(key?: string) {
    if (key === undefined) {
      if (!this.#heights.size) return
      this.#heights.clear()
      rebuildRowSums(this.#sums, this)
      return
    }
    const position = this.#index.get(key)
    const previous = this.#heights.get(key)
    if (position === undefined || previous === undefined) return
    this.#heights.delete(key)
    addRowDelta(this.#sums, position, this.estimate - previous)
  }

  heightAt(index: number) {
    const key = this.#keys[index]
    return key === undefined ? 0 : (this.#heights.get(key) ?? this.estimate)
  }
  /** Logical top of a row; `count` gives the total height. */
  top(index: number) {
    let total = 0
    for (let i = Math.trunc(Math.min(index, this.count)); i > 0; i -= i & -i)
      total += this.#sums[i]!
    return total
  }
  get totalHeight() {
    return this.top(this.count)
  }
  /** Largest prefix whose height fits the offset, skipping zero-height rows. */
  indexAt(offset: number) {
    if (this.count < 2) return 0
    let index = 0
    let sum = 0
    for (let step = 1 << (31 - Math.clz32(this.count)); step > 0; step >>>= 1) {
      const next = index + step
      if (next < this.count && sum + this.#sums[next]! <= offset) {
        sum += this.#sums[next]!
        index = next
      }
    }
    return index
  }

  /** Clamps a logical offset to where the content can scroll. */
  clamp(offset: number, height: number) {
    return Math.max(0, Math.min(offset, Math.max(0, this.totalHeight - height)))
  }

  /** The rows to realize for a logical offset: the viewport plus `overscan` on each side. */
  range(height: number, offset: number, overscan: number) {
    if (
      !Number.isFinite(height) ||
      height <= 0 ||
      !Number.isInteger(overscan) ||
      overscan < 0 ||
      !Number.isFinite(offset)
    )
      throw new RangeError(
        'Virtual list requires positive finite dimensions and nonnegative integer overscan.',
      )
    const count = this.#keys.length
    if (!count) return { start: 0, end: 0, totalHeight: 0 }
    const top = Math.max(0, offset)
    const start = Math.max(0, this.indexAt(top) - overscan)
    const last = this.indexAt(top + height)
    const end = last + (this.top(last) < top + height ? 1 : 0) + overscan
    return { start, end: Math.min(count, end), totalHeight: this.totalHeight }
  }

  /** Every row visible at a logical offset, with how far its top is from the viewport's. */
  anchor(offset: number, height: number): VirtualAnchor | undefined {
    if (!this.#keys.length) return
    let first = this.indexAt(Math.max(0, offset))
    // Scroll positions are rounded to device pixels: a row showing less than a pixel is gone.
    if (first + 1 < this.#keys.length && this.top(first + 1) - offset < 1) first++
    const rows: { key: string; delta: number }[] = []
    for (let index = first; index < this.#keys.length; index++) {
      const top = this.top(index)
      if (top >= offset + height && rows.length) break
      rows.push({ key: this.#keys[index]!, delta: top - offset })
    }
    return { index: first, rows }
  }

  /**
   * The logical offset that puts the anchor back. The first visible row that survived keeps
   * its place on screen. When none survived, the next surviving row of the previous order goes
   * to the top of the viewport, then the closest one before it, then the start.
   */
  restore(anchor: VirtualAnchor | undefined, previous: readonly string[], height: number) {
    if (!anchor || !this.#keys.length) return 0
    for (const row of anchor.rows) {
      const index = this.#index.get(row.key)
      if (index !== undefined) return this.clamp(this.top(index) - row.delta, height)
    }
    const last = anchor.rows.at(-1)?.key
    const from = last === undefined ? anchor.index : Math.max(anchor.index, previous.indexOf(last))
    for (let index = from + 1; index < previous.length; index++) {
      const found = this.#index.get(previous[index]!)
      if (found !== undefined) return this.clamp(this.top(found), height)
    }
    for (let index = Math.min(anchor.index, previous.length) - 1; index >= 0; index--) {
      const found = this.#index.get(previous[index]!)
      if (found !== undefined) return this.clamp(this.top(found), height)
    }
    return 0
  }

  /** The logical offset that shows a row at the start, centre or end of the viewport. */
  align(index: number, align: VirtualAlign, height: number) {
    const top = this.top(index)
    const size = this.heightAt(index)
    const target =
      align === 'start' ? top : align === 'end' ? top + size - height : top + (size - height) / 2
    return this.clamp(target, height)
  }
}

/** The offset that shows row `index` of a fixed-height list at the start, centre or end. */
export function fixedAlignment(
  index: number,
  count: number,
  rowHeight: number,
  height: number,
  align: VirtualAlign,
) {
  const top = index * rowHeight
  const target =
    align === 'start'
      ? top
      : align === 'end'
        ? top + rowHeight - height
        : top + (rowHeight - height) / 2
  return Math.max(0, Math.min(target, Math.max(0, count * rowHeight - height)))
}
