import { validateChoices, type ChoiceOption, type ChoiceValue } from './choice.js'

export type SegmentedOption = Pick<ChoiceOption, 'value' | 'label' | 'disabled'>
export const segmentedMotion = Object.freeze({
  duration: 180,
  ease: 'easeOut',
  cssEase: 'ease-out',
} as const)

/** The space between two segments, across a row and between rows. */
export const segmentGap = 4

/**
 * How many segments share a row when they may flow onto more than one: the fewest rows in which
 * a segment is at least as wide as `widest` (the widest word of any label, with the padding of a
 * segment), spread so the rows differ by one segment at most. Four segments become two and two,
 * never three and one. Without a width to measure, every segment stays on one row.
 */
export function segmentedColumns(count: number, available: number, widest: number) {
  if (count < 2 || !(available > 0) || !(widest > 0)) return Math.max(1, count)
  let fit = 1
  for (let columns = count; columns > 1; columns--)
    if ((available - segmentGap * (columns - 1)) / columns + 0.5 >= widest) {
      fit = columns
      break
    }
  return Math.ceil(count / Math.ceil(count / fit))
}

/**
 * The tracks of a grid for segments in rows of `columns`, and how many each segment spans: a
 * last row that holds fewer segments shares the whole width among them.
 */
export function segmentedTracks(count: number, columns: number) {
  const per = Math.max(1, Math.min(columns, count))
  const last = count % per || per
  const tracks = last === per ? per : (per * last) / greatestDivisor(per, last)
  return {
    tracks,
    spans: Array.from({ length: count }, (_, index) =>
      index >= count - last ? tracks / last : tracks / per,
    ),
  }
}

function greatestDivisor(a: number, b: number): number {
  return b ? greatestDivisor(b, a % b) : a
}

/** The words of a label that a segment never breaks when it may flow onto more rows. */
export const segmentWords = (label: string) => label.split(/\s+/).filter(Boolean)

export function validateSegments(
  options: readonly SegmentedOption[],
  value: ChoiceValue | null,
  label: string,
) {
  validateChoices(options, value)
  if (typeof label !== 'string' || !label.trim())
    throw new TypeError('SegmentedControl needs a non-empty label.')
}

/** A segmented choice follows radio behavior: arrows both focus and request selection. */
export function segmentedFocusTarget(
  options: readonly SegmentedOption[],
  value: ChoiceValue,
  key: string,
  rtl = false,
): SegmentedOption | undefined {
  const enabled = options.filter((option) => !option.disabled)
  if (key === 'Home') return enabled[0]
  if (key === 'End') return enabled[enabled.length - 1]
  const direction = {
    ArrowRight: rtl ? -1 : 1,
    ArrowLeft: rtl ? 1 : -1,
    ArrowDown: 1,
    ArrowUp: -1,
  }[key]
  if (!direction) return
  const index = enabled.findIndex((option) => option.value === value)
  return enabled[(index + direction + enabled.length) % enabled.length]
}
