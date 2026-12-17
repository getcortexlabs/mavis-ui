export type SheetSnap = number | `${number}%` | 'content'

/** A controlled point must have a home even before a lazy controller is attached. */
export function sheetStops({
  snapPoints,
  snap,
  fullscreen,
}: {
  snapPoints?: readonly SheetSnap[]
  snap?: SheetSnap
  fullscreen: boolean
}): readonly SheetSnap[] {
  const points: readonly SheetSnap[] = snapPoints ?? [fullscreen ? '100%' : 'content']
  if (
    !points.length ||
    new Set(points).size !== points.length ||
    points.some(
      (point) =>
        point !== 'content' &&
        !(typeof point === 'number'
          ? Number.isFinite(point) && point > 0
          : /^(?:\d+(?:\.\d+)?|\.\d+)%$/.test(point) &&
            parseFloat(point) > 0 &&
            parseFloat(point) <= 100),
    ) ||
    (snap !== undefined && !points.includes(snap))
  )
    throw new RangeError('Invalid MSheet snap or snapPoints.')
  return points
}

/** Why a sheet closed: the component's own control, a platform dismissal, or `open` set to false. */
export type SheetCloseReason = 'button' | 'backdrop' | 'escape' | 'back' | 'swipe' | 'program'

export type SheetName =
  { title: string; accessibilityLabel?: string } | { title?: string; accessibilityLabel: string }

export const sheetCloseReasons: readonly SheetCloseReason[] = [
  'button',
  'backdrop',
  'escape',
  'back',
  'swipe',
  'program',
]

export function checkSheetName(title: string | undefined, label: string | undefined) {
  const name = title?.trim() || label?.trim()
  if (!name) throw new RangeError('A sheet needs a nonempty title or accessibilityLabel')
  return name
}

/** Web focus destination, resolved after the native dialog close event. A string is an element ID. */
export type SheetReturnFocus =
  | string
  | false
  | ((
      reason: SheetCloseReason,
    ) =>
      | { readonly isConnected: boolean; focus(options?: { preventScroll?: boolean }): unknown }
      | null
      | undefined)
