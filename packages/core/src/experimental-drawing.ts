import type { MotionBinding, MotionOptions, MotionPlayback } from './experimental.js'
import type { MotionControlledPlayback } from './experimental-playback.js'

/** Plain-text paint: one gradient clipped to the glyphs, with an optional moving sheen. */
export interface MotionTextGradientOptions {
  colors: readonly string[]
  stops?: readonly number[]
  /** Degrees clockwise from left-to-right. */
  angle?: number
  sheen?: { color?: string; width?: number; direction?: 'left' | 'right' }
}
export interface MotionTextGradient extends MotionBinding {
  /** False when the renderer paints ordinary text instead, for example under forced colors. */
  readonly supported: boolean
  readonly suspended: boolean
  /** Sweeps the sheen once; the static gradient fill stays when it ends or is stopped. */
  play(options?: MotionOptions): MotionControlledPlayback
  stop(): void
  suspend(): void
  resume(): void
  /** Re-read the text after a font or layout change that the renderer cannot observe. */
  refresh(): void
}
export interface MotionTextGradientAdapter extends Omit<MotionTextGradient, 'disposed' | 'play'> {
  play(options?: MotionOptions): MotionPlayback
}

export type MotionDrawingItem = { id: string; style: string } & (
  | { kind: 'circle'; cx: number; cy: number; radius: number }
  | { kind: 'rect'; x: number; y: number; width: number; height: number }
  | { kind: 'path'; d: string }
)
export interface MotionDrawingStyle {
  fill?: string
  stroke?: string
  strokeWidth?: number
  lineCap?: 'butt' | 'round' | 'square'
  lineJoin?: 'miter' | 'round' | 'bevel'
  fillRule?: 'nonzero' | 'evenodd'
}
export interface MotionDrawingValues {
  items?: readonly MotionDrawingItem[]
  styles?: Readonly<Record<string, MotionDrawingStyle>>
}
export interface MotionDrawingOptions extends MotionDrawingValues {
  viewBox: readonly [number, number, number, number]
  items: readonly MotionDrawingItem[]
  styles: Readonly<Record<string, MotionDrawingStyle>>
}
export interface MotionDrawingSnapshot {
  items: number
  styles: number
  attached: boolean
}
/** Decorative, retained geometry on one surface. Item updates are immediate, not sampled. */
export interface MotionDrawing extends MotionBinding {
  readonly suspended: boolean
  /** Validates the whole next drawing before replacing items and/or styles. */
  set(values: MotionDrawingValues): void
  /** Replaces existing items by id, keeping their order. */
  update(items: readonly MotionDrawingItem[]): void
  snapshot(): MotionDrawingSnapshot
  suspend(): void
  resume(): void
}
export type MotionDrawingAdapter = Omit<MotionDrawing, 'disposed'>

/** The budgets every renderer accepts for one drawing. */
export const motionDrawingLimits = Object.freeze({ items: 1024, styles: 64 })

/**
 * Rejects a drawing over budget instead of dropping items: a decorative batch that
 * silently lost data would draw a different chart. Summarize or split the data first.
 */
export function checkMotionDrawing(values: MotionDrawingValues) {
  if (values.items && values.items.length > motionDrawingLimits.items)
    throw new RangeError(
      `A drawing holds at most ${motionDrawingLimits.items} items; got ${values.items.length}. Summarize the data or split it across surfaces.`,
    )
  if (values.styles && Object.keys(values.styles).length > motionDrawingLimits.styles)
    throw new RangeError(
      `A drawing holds at most ${motionDrawingLimits.styles} styles; got ${Object.keys(values.styles).length}.`,
    )
  const ids = new Set<string>()
  for (const item of values.items ?? []) {
    if (ids.has(item.id)) throw new TypeError(`Drawing item ids must be unique: "${item.id}".`)
    ids.add(item.id)
  }
}

export interface MotionGlyphSurface {
  /** Only an MText with an explicit text prop; rich, slotted or interactive text is rejected. */
  gradientText(options: MotionTextGradientOptions): MotionTextGradient
  drawing(options: MotionDrawingOptions): MotionDrawing
}
export interface MotionGlyphAdapter {
  gradientText(options: MotionTextGradientOptions): MotionTextGradientAdapter
  drawing(options: MotionDrawingOptions): MotionDrawingAdapter
}

/**
 * `presentation` (default) releases every resource when the view leaves, including KeepAlive.
 * `retained` keeps shapes, drawings and paint while a cached view is away: they pause when it
 * leaves and resume when it returns; only unmount or replacing the view disposes them.
 */
export type MotionSurfaceLifetime = 'presentation' | 'retained'
export interface MotionSurfaceOptions {
  lifetime?: MotionSurfaceLifetime
}
