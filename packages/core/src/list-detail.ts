import { componentMotion } from './motion.js'
import type { MavisTheme } from './theme/types.js'

/** A record's identity in a list-detail composition: never its position in the list. */
export type ListDetailKey = string | number
/** Both panes side by side, or one pane at a time. */
export type ListDetailLayout = 'split' | 'stack'
/** `auto` chooses a layout from the container width and the breakpoint. */
export type ListDetailPolicy = 'auto' | ListDetailLayout
export type ListDetailPane = 'list' | 'detail'
/** Why the composition asks its owner for another selection. */
export type ListDetailReason = 'select' | 'back'

const layouts = ['split', 'stack'] as const

export function isListDetailKey(value: unknown): value is ListDetailKey {
  return typeof value === 'string'
    ? value.length > 0
    : typeof value === 'number' && Number.isFinite(value)
}

export function checkListDetailKey(value: unknown): asserts value is ListDetailKey | null {
  if (value !== null && !isListDetailKey(value))
    throw new TypeError('A list-detail key is a non-empty string or a finite number.')
}

export interface ListDetailPolicyOptions {
  layout: ListDetailPolicy
  /** The container width, in CSS pixels on Web and DIPs on native, from which both panes show. */
  breakpoint: number
  /** The layout before the container is measured: on the server and in the first client render. */
  initialLayout: ListDetailLayout
}

/** Unmeasured (server, first render) and empty widths keep the initial layout. */
export function listDetailLayout(
  options: ListDetailPolicyOptions,
  width?: number,
): ListDetailLayout {
  if (!['auto', ...layouts].includes(options.layout))
    throw new TypeError(`Unknown list-detail layout: ${String(options.layout)}`)
  if (!layouts.includes(options.initialLayout))
    throw new TypeError(`Unknown initial list-detail layout: ${String(options.initialLayout)}`)
  if (!Number.isFinite(options.breakpoint) || options.breakpoint <= 0)
    throw new RangeError('The list-detail breakpoint must be a positive width.')
  if (options.layout !== 'auto') return options.layout
  if (width === undefined || !(width > 0)) return options.initialLayout
  return width >= options.breakpoint ? 'split' : 'stack'
}

/** Which panes can be seen and reached. A stack shows the detail while a record is selected. */
export function listDetailPanes(
  layout: ListDetailLayout,
  selected: ListDetailKey | null,
): Readonly<Record<ListDetailPane, boolean>> {
  return layout === 'split'
    ? { list: true, detail: true }
    : { list: selected === null, detail: selected !== null }
}

export function checkListWidth(width: number) {
  if (!Number.isFinite(width) || width <= 0)
    throw new RangeError('listWidth must be a positive width.')
  return width
}

/**
 * The arrival of the pane a stack turns to: the detail comes from the inline end, the list from
 * the inline start, as forward and backward navigation do. Adapters own reduced motion.
 */
export function listDetailEntrance(theme: MavisTheme, pane: ListDetailPane, rtl: boolean) {
  const distance = theme.motion.enterOffset * 3
  const side = (pane === 'detail' ? 1 : -1) * (rtl ? -1 : 1)
  return {
    keyframes: { opacity: [0, 1], x: [side * distance, 0] },
    transition: componentMotion(theme, 'layout'),
  }
}
