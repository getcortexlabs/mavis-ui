import { Application, ListView, Utils, type View } from '@nativescript/core'
import type { MavisListView } from './measured-list'

export type { MavisListView }

declare const NSIndexPath: { indexPathForRowInSection(row: number, section: number): unknown }
declare const UIView: { performWithoutAnimation(changes: () => void): void }
declare function CGPointMake(x: number, y: number): unknown

interface Heights {
  getHeight(index: number, section?: number): number | undefined
  setHeight(index: number, value: number, section?: number): void
}

let created: (new () => MavisListView) | undefined
/**
 * Core's UITableView keeps measured heights by row position, so an insert above gave every
 * row below the height of the item that used to be there. Measured MVirtualList rows keep
 * them by key instead, forget them when the width or the text size changes (keeping the first
 * visible row where it was), and report a realized row that grows to the table.
 */
export function mavisListView() {
  if (created) return created
  const core = ListView.prototype as unknown as Heights
  class MeasuredListView extends ListView {
    rowKey?: (item: unknown) => string
    readonly measuredHeights = new Map<string, number>()
    private measuredWidth?: number
    private heightsChanged?: ReturnType<typeof setTimeout>
    private readonly fontScaleChanged = () => {
      if (!this.rowKey || !this.isLoaded) return
      this.keepFirstRow(() => {
        this.measuredHeights.clear()
        this.refresh()
      })
    }

    private itemAt(index: number): unknown {
      const items = this.items as unknown
      if (Array.isArray(items)) return items[index]
      return (items as { getItem?(index: number): unknown } | undefined)?.getItem?.(index)
    }
    private keyAt(index: number) {
      const item = this.itemAt(index)
      return item == null || !this.rowKey ? undefined : this.rowKey(item)
    }
    private indexOfKey(key: string) {
      const count = (this.items as { length?: number } | undefined)?.length ?? 0
      for (let index = 0; index < count; index++) if (this.keyAt(index) === key) return index
      return -1
    }

    getHeight(index: number, section = 0) {
      if (!this.rowKey) return core.getHeight.call(this, index, section)
      const key = this.keyAt(index)
      return key === undefined ? undefined : this.measuredHeights.get(key)
    }
    setHeight(index: number, value: number, section = 0) {
      if (!this.rowKey) return core.setHeight.call(this, index, value, section)
      const key = this.keyAt(index)
      if (key !== undefined) this.measuredHeights.set(key, value)
    }

    public measure(widthMeasureSpec: number, heightMeasureSpec: number) {
      const width = Utils.layout.getMeasureSpecSize(widthMeasureSpec)
      const resized =
        !!this.rowKey &&
        this.isLoaded &&
        width > 0 &&
        this.measuredWidth !== undefined &&
        width !== this.measuredWidth
      if (width > 0) this.measuredWidth = width
      if (!resized) return super.measure(widthMeasureSpec, heightMeasureSpec)
      this.keepFirstRow(() => {
        this.measuredHeights.clear()
        super.measure(widthMeasureSpec, heightMeasureSpec)
      })
    }

    public onMeasure(widthMeasureSpec: number, heightMeasureSpec: number) {
      super.onMeasure(widthMeasureSpec, heightMeasureSpec)
      const rowKey = this.rowKey
      if (!rowKey) return
      let grown = false
      this.eachChildView((child: View) => {
        const item = child.bindingContext
        if (item == null) return true
        const key = rowKey(item)
        const known = this.measuredHeights.get(key)
        const height = child.getMeasuredHeight()
        if (known !== undefined && height > 0 && Math.abs(height - known) >= 1) {
          this.measuredHeights.set(key, height)
          grown = true
        }
        return true
      })
      if (grown && this.heightsChanged === undefined)
        this.heightsChanged = setTimeout(() => {
          this.heightsChanged = undefined
          const table = this.ios
          if (!this.isLoaded || !table) return
          // UIKit would animate the new heights on its own: motion belongs to Jolt.
          UIView.performWithoutAnimation(() => {
            table.beginUpdates()
            table.endUpdates()
          })
        })
    }

    public onLoaded() {
      super.onLoaded()
      Application.on(Application.fontScaleChangedEvent, this.fontScaleChanged)
    }
    public onUnloaded() {
      Application.off(Application.fontScaleChangedEvent, this.fontScaleChanged)
      if (this.heightsChanged !== undefined) clearTimeout(this.heightsChanged)
      this.heightsChanged = undefined
      super.onUnloaded()
    }

    /** Runs a change that forgets heights, then puts the first visible row back where it was. */
    private keepFirstRow(change: () => void) {
      const table = this.ios
      if (!table) return change()
      const top = table.contentOffset.y + table.adjustedContentInset.top
      const paths = table.indexPathsForVisibleRows
      let first: { row: number; local: number } | undefined
      for (let index = 0; index < (paths?.count ?? 0); index++) {
        const path = paths.objectAtIndex(index)
        const rect = table.rectForRowAtIndexPath(path)
        if (rect.origin.y + rect.size.height > top && (!first || path.row < first.row))
          first = { row: path.row, local: top - rect.origin.y }
      }
      const key = first && this.keyAt(first.row)
      change()
      if (key === undefined || !first) return
      const local = first.local
      void Promise.resolve().then(() => {
        const index = this.indexOfKey(key)
        if (!this.isLoaded || index < 0) return
        table.layoutIfNeeded()
        const path = NSIndexPath.indexPathForRowInSection(index, 0)
        if (!table.cellForRowAtIndexPath(path)) {
          table.scrollToRowAtIndexPathAtScrollPositionAnimated(path, 1, false)
          table.layoutIfNeeded()
        }
        const start = table.rectForRowAtIndexPath(path).origin.y
        const minimum = -table.adjustedContentInset.top
        const maximum = Math.max(
          minimum,
          table.contentSize.height - table.bounds.size.height + table.adjustedContentInset.bottom,
        )
        table.setContentOffsetAnimated(
          CGPointMake(
            table.contentOffset.x,
            Math.min(maximum, Math.max(minimum, start + local + minimum)),
          ),
          false,
        )
      })
    }
  }
  return (created = MeasuredListView)
}
