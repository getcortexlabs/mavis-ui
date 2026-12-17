import type { MavisListView } from './measured-list'
import {
  isIOS,
  ListView,
  type EventData,
  type ItemEventData,
  type TouchGestureEventData,
  type View,
} from '@nativescript/core'
import type { NativeListAdapter } from '@rafaelaugusto/jolt'

declare const NSIndexPath: { indexPathForRowInSection(row: number, section: number): unknown }
declare function CGPointMake(x: number, y: number): unknown

/** Read attached cells, since Core also exposes cells parked in its recycling cache. */
function visibleRows(list: ListView) {
  const rows: { index: number; top: number; target: View }[] = []
  if (isIOS) {
    const table = list.ios
    const paths = table.indexPathsForVisibleRows
    const top = table.contentOffset.y + table.adjustedContentInset.top
    for (let n = 0; n < (paths?.count ?? 0); n++) {
      const path = paths.objectAtIndex(n)
      const rect = table.rectForRowAtIndexPath(path)
      const target = table.cellForRowAtIndexPath(path)?.view
      if (target && rect.origin.y + rect.size.height > top)
        rows.push({ index: path.row, target, top: rect.origin.y - top })
    }
  } else {
    const native = list.android
    list.eachChildView((target) => {
      if (!target.nativeViewProtected) return true
      const index = native.getPositionForView(target.nativeViewProtected)
      const cell = native.getChildAt(index - native.getFirstVisiblePosition())
      if (index >= 0 && cell && cell.getBottom() > native.getPaddingTop())
        rows.push({ index, target, top: cell.getTop() - native.getPaddingTop() })
      return true
    })
  }
  return rows.sort((a, b) => a.index - b.index)
}

function place(list: ListView, index: number, top: number) {
  if (!isIOS) {
    list.android.setSelectionFromTop(index, top)
    return
  }
  const table = list.ios
  if (table.tracking || table.dragging || table.decelerating) return
  // Heights measured during reload can still have a pending restore for the old row number.
  ;(list as MavisListView).cancelHeightRestore?.()
  const path = NSIndexPath.indexPathForRowInSection(index, 0)
  if (!table.cellForRowAtIndexPath(path))
    table.scrollToRowAtIndexPathAtScrollPositionAnimated(path, 1, false)
  table.layoutIfNeeded()
  const start = table.rectForRowAtIndexPath(path).origin.y
  const min = -table.adjustedContentInset.top
  const max = Math.max(
    min,
    table.contentSize.height - table.bounds.size.height + table.adjustedContentInset.bottom,
  )
  table.setContentOffsetAnimated(
    CGPointMake(table.contentOffset.x, Math.max(min, Math.min(max, start - top + min))),
    false,
  )
}

/** A second change may arrive before the native view has laid out the first. Carry the
 * original visible identities across that interval, then let Jolt animate the committed rows. */
export function measuredChanges(
  list: ListView,
  render: (items: readonly unknown[]) => void,
): NativeListAdapter<unknown> {
  let anchor: { key: string | number; index: number; top: number }[] | undefined
  let revision = 0
  let touching = false
  const releaseAnchor = () => {
    revision++
    anchor = undefined
  }
  const items = () => list.items as readonly unknown[]
  return {
    view: list,
    items,
    render,
    rows() {
      const current = items()
      return visibleRows(list).flatMap(({ index, target }) =>
        index < current.length ? [{ item: current[index], target }] : [],
      )
    },
    layout(callback) {
      const frame = requestAnimationFrame(() => {
        if (!list.isLoaded) return
        if (isIOS) list.ios.layoutIfNeeded()
        callback()
      })
      return () => cancelAnimationFrame(frame)
    },
    anchor(keys) {
      const version = ++revision
      if (touching) return () => {}
      anchor ??= visibleRows(list).flatMap(({ index, top }) =>
        keys[index] === undefined ? [] : [{ key: keys[index]!, index, top }],
      )
      return (next) => {
        if (version !== revision) return
        if (!anchor?.length || !next.length) return releaseAnchor()
        // Usually the first key survives. Do not allocate an index of the entire feed per edit.
        const ids: readonly (string | number)[] = next
        let row = anchor[0]!
        let index = ids.indexOf(row.key)
        if (index < 0 && anchor.length > 1) {
          const remaining = new Set(ids)
          row = anchor.find((entry) => remaining.has(entry.key)) ?? row
          index = ids.indexOf(row.key)
        }
        place(list, index < 0 ? Math.min(row.index, next.length - 1) : index, row.top)
        requestAnimationFrame(() => {
          if (version === revision) releaseAnchor()
        })
      }
    },
    observeRecycling(recycle) {
      const loading = (event: EventData) => {
        const view = (event as ItemEventData).view
        if (view) recycle(view)
      }
      const touch = (event: EventData) => {
        const { action } = event as TouchGestureEventData
        touching = action === 'down' || action === 'move'
        releaseAnchor()
      }
      list.on(ListView.itemLoadingEvent, loading)
      list.on('touch', touch)
      return () => {
        touching = false
        releaseAnchor()
        list.off('touch', touch)
        list.off(ListView.itemLoadingEvent, loading)
      }
    },
  }
}
