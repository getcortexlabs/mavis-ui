import type { ChartGeometry } from './chart.js'
import { validateMotion } from './motion.js'
import type { MavisTheme } from './theme/types.js'

const unit = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0)

/**
 * How much of an entrance has reached a mark placed at `at` (0–1 along the reading order).
 * One playback drives the whole stagger, so the engine stays the only clock.
 */
export function entranceShare(progress: number, at: number, spread = 0.45) {
  const p = unit(progress)
  if (p >= 1) return 1
  const s = unit(spread)
  return s >= 1 ? (p >= unit(at) ? 1 : 0) : unit((p - unit(at) * s) / (1 - s))
}

/** A chart's first appearance: unhurried, finished well before a reader looks away. */
export function chartEntranceMotion(theme: Readonly<MavisTheme>) {
  validateMotion(theme.motion)
  return {
    type: 'tween' as const,
    duration: Math.round(theme.motion.enterDuration * 4.5),
    ease: 'easeOut' as const,
  }
}

/** Emphasis follows the pointer quickly with a trace of the theme's bounce. */
export function emphasisMotion(theme: Readonly<MavisTheme>) {
  validateMotion(theme.motion)
  return {
    type: 'spring' as const,
    duration: theme.motion.releaseDuration * 0.8,
    bounce: Math.min(0.3, theme.motion.releaseBounce * 0.7),
  }
}

/** A needle that overshoots a little and settles with the theme's release spring. */
export function settleMotion(theme: Readonly<MavisTheme>) {
  validateMotion(theme.motion)
  return {
    type: 'spring' as const,
    duration: theme.motion.releaseDuration * 1.5,
    bounce: Math.min(0.4, theme.motion.releaseBounce * 0.8),
  }
}

export interface ChartEmphasis {
  /** 1 keeps a series at full strength; 0 quiets it behind the emphasized one. */
  series: number[]
  /** The emphasized series draws a heavier line. */
  lift: number[]
  marks: number[][]
  /** Only the emphasized mark: a bar at full strength or a larger point. */
  focus: number[][]
}

/** Presentation weights for one emphasized mark, or none. Values stay canonical elsewhere. */
export function chartEmphasis(
  geometry: ChartGeometry,
  selected: { category: number; series: number } | null,
): ChartEmphasis {
  const on = (s: number, c: number) =>
    selected && selected.series === s && selected.category === c ? 1 : 0
  return {
    series: geometry.series.map((_, s) => (!selected || selected.series === s ? 1 : 0)),
    lift: geometry.series.map((_, s) => (selected?.series === s ? 1 : 0)),
    marks: geometry.series.map((series, s) =>
      series.points.map((_, c) => (selected ? on(s, c) : 1)),
    ),
    focus: geometry.series.map((series, s) => series.points.map((_, c) => on(s, c))),
  }
}

/** Mixes two emphasis states; anything absent from either side reads as its resting value. */
export function mixEmphasis(
  from: ChartEmphasis | undefined,
  to: ChartEmphasis,
  progress: number,
): ChartEmphasis {
  if (!from) return to
  const t = Number.isFinite(progress) ? progress : 1
  const mix = (a: number | undefined, b: number) => (a === undefined ? b : a + (b - a) * t)
  return {
    series: to.series.map((value, s) => mix(from.series[s], value)),
    lift: to.lift.map((value, s) => mix(from.lift[s], value)),
    marks: to.marks.map((row, s) => row.map((value, c) => mix(from.marks[s]?.[c], value))),
    focus: to.focus.map((row, s) => row.map((value, c) => mix(from.focus[s]?.[c], value))),
  }
}

/** Resting presentation for one emphasis state: what SSR and a settled frame both draw. */
export const chartInk = {
  line: (weight: number) => 0.3 + 0.7 * unit(weight),
  bar: (weight: number) => 0.45 + 0.55 * unit(weight),
  stroke: (lift: number) => 2.5 + 0.9 * Math.max(0, lift),
  radius: (focus: number) => 3 + 2.5 * Math.max(0, focus),
}

/**
 * The segment under a point in the donut's own box (0–1 on both axes). The ring is drawn
 * clockwise from twelve o'clock with radius 40 of 100; `strokeWidth` uses the same units.
 */
export function donutHitTest(
  segments: readonly { id: string; start: number; end: number; ratio: number }[],
  x: number,
  y: number,
  strokeWidth: number,
) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  const dx = x * 100 - 50,
    dy = y * 100 - 50
  const distance = Math.hypot(dx, dy),
    reach = Math.max(6, strokeWidth / 2 + 4)
  if (Math.abs(distance - 40) > reach) return null
  const turn = (Math.atan2(dx, -dy) / (Math.PI * 2) + 1) % 1
  return (
    segments.find((segment) => segment.ratio > 0 && turn >= segment.start && turn < segment.end)
      ?.id ?? null
  )
}

/** Where a pulled-out slice travels: outward through the middle of its arc. */
export function donutPull(segment: { start: number; end: number }, distance: number) {
  const angle = ((segment.start + segment.end) / 2) * Math.PI * 2
  const round = (value: number) => Math.round(value * 100) / 100
  return { x: round(Math.sin(angle) * distance), y: round(-Math.cos(angle) * distance) }
}

/** The ring closes around in one continuous sweep: each arc starts where the last one ends. */
export function donutSweep(
  segment: { start: number; ratio: number },
  segments: readonly { start: number; ratio: number }[],
  theme: Readonly<MavisTheme>,
) {
  validateMotion(theme.motion)
  const total = theme.motion.enterDuration * 5,
    drawn = segments.filter((item) => item.ratio > 0)
  const first = drawn[0] === segment,
    last = drawn[drawn.length - 1] === segment
  return {
    type: 'tween' as const,
    delay: Math.round(segment.start * total),
    duration: Math.max(60, Math.round(segment.ratio * total)),
    ease:
      first && last
        ? ('easeInOut' as const)
        : first
          ? ('easeIn' as const)
          : last
            ? ('easeOut' as const)
            : ('linear' as const),
  }
}

export type GaugeTone = 'success' | 'warning' | 'danger'
export interface GaugeZone {
  /** The zone starts at this value and runs to the next zone or the maximum. */
  from: number
  tone: GaugeTone
  /** Read with the value, so the meaning never depends on color alone. */
  label?: string
}
const severity: Record<GaugeTone, number> = { success: 0, warning: 1, danger: 2 }

export function validateGaugeZones(zones: readonly GaugeZone[], min: number, max: number) {
  if (zones.length > 6) throw new RangeError('Gauge supports at most 6 zones.')
  let previous = -Infinity
  for (const zone of zones) {
    if (!Number.isFinite(zone.from) || zone.from < min || zone.from > max || zone.from <= previous)
      throw new RangeError('Gauge zones need increasing values within min and max.')
    if (!(zone.tone in severity))
      throw new TypeError('Gauge zone tone must be success, warning or danger.')
    if (zone.label !== undefined && !zone.label.trim())
      throw new TypeError('Gauge zone labels cannot be empty.')
    previous = zone.from
  }
  return zones
}

/** The zone holding a value, with its arc span; null below the first zone. */
export function gaugeZone(value: number, min: number, max: number, zones: readonly GaugeZone[]) {
  let found = -1
  zones.forEach((zone, index) => {
    if (value >= zone.from) found = index
  })
  return found < 0 ? null : { ...gaugeBands(min, max, zones)[found]!, index: found }
}

export function gaugeBands(min: number, max: number, zones: readonly GaugeZone[]) {
  const span = max - min
  return zones.map((zone, index) => ({
    ...zone,
    start: span > 0 ? (zone.from - min) / span : 0,
    end: span > 0 ? ((zones[index + 1]?.from ?? max) - min) / span : 1,
  }))
}

/** True only when a value moves into a more serious warning or danger zone. */
export function gaugeEscalates(next: GaugeTone | undefined, previous: GaugeTone | undefined) {
  return (
    next !== undefined &&
    next !== 'success' &&
    severity[next] > (previous === undefined ? -1 : severity[previous])
  )
}

/** A heatmap lights up week by week, with a small lean down each column. */
export function heatmapWave(
  column: number,
  row: number,
  columns: number,
  theme: Readonly<MavisTheme>,
) {
  validateMotion(theme.motion)
  const sweep = theme.motion.enterDuration * 3
  const across = columns > 1 ? Math.max(0, Math.min(1, column / (columns - 1))) : 0
  return Math.round(across * sweep + Math.max(0, Math.min(6, row)) * 14)
}
