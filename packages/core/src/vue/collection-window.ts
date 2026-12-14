import type { CollectionWindowOptions } from '../virtual-rows.js'
import type { DashboardRect } from '../dashboard.js'

export interface CollectionWindow {
  readonly attrs: Record<string, unknown>
  readonly height: number
  readonly count: number
  update(keys: readonly string[], items: readonly unknown[]): void
  dispose(): void
  indices(...retain: (string | null | undefined)[]): number[]
  item(index: number): Record<string, unknown>
  space(start: number, end: number): number
  reveal(key: string): void
  rect(index: number): DashboardRect | undefined
}

/** Created once per table or lane. Only indices() and space() subscribe to scrolling. */
export type CreateCollectionWindow = (
  options: CollectionWindowOptions,
  keys: readonly string[],
  items: readonly unknown[],
  gap?: number,
) => CollectionWindow
