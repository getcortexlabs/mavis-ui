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
    private anchorRevision = 0
    cancelHeightRestore() {
      this.anchorRevision++
    }
    private layoutWidth?: number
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
      // GridLayout can measure a child at multiple candidate widths in one layout pass.
      // Core reloads its table for every new spec. Keep the width actually assigned to us
      // until layout commits a new one.
      const width = this.rowKey && this.layoutWidth
      if (!width) return super.measure(widthMeasureSpec, heightMeasureSpec)
      const spec = Utils.layout.makeMeasureSpec(width, Utils.layout.EXACTLY)
      return super.measure(spec, heightMeasureSpec)
    }

    public layout(left: number, top: number, right: number, bottom: number, setFrame = true) {
      const width = right - left
      if (!this.rowKey || width <= 0 || width === this.layoutWidth)
        return super.layout(left, top, right, bottom, setFrame)
      // Changing the UITableView frame already changes its estimates and content offset.
      // Capture the reading position before Core assigns that frame.
      this.keepFirstRow(() => {
        this.layoutWidth = width
        this.measuredHeights.clear()
        super.layout(left, top, right, bottom, setFrame)
        const spec = Utils.layout.makeMeasureSpec(width, Utils.layout.EXACTLY)
        super.measure(spec, Utils.layout.makeMeasureSpec(bottom - top, Utils.layout.EXACTLY))
        this.ios.layoutIfNeeded()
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
          this.keepFirstRow(() =>
            UIView.performWithoutAnimation(() => {
              table.beginUpdates()
              table.endUpdates()
            }),
          )
        })
    }

    public onLoaded() {
      super.onLoaded()
      Application.on(Application.fontScaleChangedEvent, this.fontScaleChanged)
    }
    public onUnloaded() {
      this.anchorRevision++
      Application.off(Application.fontScaleChangedEvent, this.fontScaleChanged)
      if (this.heightsChanged !== undefined) clearTimeout(this.heightsChanged)
      this.heightsChanged = undefined
      super.onUnloaded()
    }

    /** Runs a change that forgets heights, then puts the first visible row back where it was. */
    private keepFirstRow(change: () => void) {
      const table = this.ios
      if (!table || table.tracking || table.dragging || table.decelerating) return change()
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
      const version = ++this.anchorRevision
      const restore = () => {
        if (
          version !== this.anchorRevision ||
          !this.isLoaded ||
          table.tracking ||
          table.dragging ||
          table.decelerating
        )
          return
        const index = this.indexOfKey(key)
        if (index < 0) return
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
      }
      void Promise.resolve().then(restore)
      requestAnimationFrame(restore)
    }
  }
  return (created = MeasuredListView)
}
