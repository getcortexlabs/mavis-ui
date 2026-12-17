import { ListView } from '@nativescript/core'

/** The list MVirtualList renders, with what measured rows need. */
export type MavisListView = ListView & {
  /** A structural restore takes precedence over a pending height-only restore. */
  cancelHeightRestore?(): void
  /** Set for measured rows: what identifies the item a row shows. */
  rowKey?: (item: unknown) => string
  /** Measured heights in device pixels, by key. */
  readonly measuredHeights: Map<string, number>
}

let created: (new () => MavisListView) | undefined
/**
 * Android lays out measured rows itself and keeps the first visible row and its offset
 * through width and content changes. The class is made on first use, when the list is created.
 */
export function mavisListView(): new () => MavisListView {
  return (created ??= class extends ListView {
    rowKey?: (item: unknown) => string
    readonly measuredHeights = new Map<string, number>()
  })
}
