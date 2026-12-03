import { ListView } from '@nativescript/core'

/**
 * The list MVirtualList renders. Android lays out measured rows itself and keeps the first
 * visible row and its offset through width and content changes; iOS keeps heights by key.
 */
export class MavisListView extends ListView {
  /** Set for measured rows: what identifies the item a row shows. */
  rowKey?: (item: unknown) => string
  /** Measured heights in device pixels, by key. */
  readonly measuredHeights = new Map<string, number>()
}
