const maximum = 256
const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined

/** The Jolt plain-text presentation budget, including a code-point fallback on older hosts. */
export function withinTextMotionBudget(text: string) {
  if (text.length <= maximum) return true
  let count = 0
  for (const _ of segmenter?.segment(text) ?? text) {
    if (++count > maximum) return false
  }
  return true
}
