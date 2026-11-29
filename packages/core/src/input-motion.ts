export interface FloatingLabelGeometry {
  raised: boolean
  /** Border box height of the editor. */
  fieldHeight: number
  /** Font sizes of the label at rest (the editor's) and raised (the caption's). */
  fontSize: number
  raisedFontSize: number
  /** Unitless line height of the label. */
  lineHeight: number
  /** How far the editor's text starts after the raised label, along the inline axis. */
  inset: number
  multiline: boolean
  paddingY: number
  border: number
}

/** A label pose: inline offset, vertical center below the editor's top edge, and font size. */
export interface FloatingLabelPose {
  inset: number
  center: number
  fontSize: number
}

/**
 * Raised, the label's center lies on the editor's top border; at rest it covers the first line
 * of the empty editor at the editor's own size.
 */
export function floatingLabelPose(geometry: Readonly<FloatingLabelGeometry>): FloatingLabelPose {
  const { fontSize, border } = geometry
  if (geometry.raised)
    return { inset: 0, center: border / 2, fontSize: Math.min(fontSize, geometry.raisedFontSize) }
  const line = fontSize * geometry.lineHeight
  const center = geometry.multiline
    ? border + geometry.paddingY + line / 2
    : Math.max(line / 2, geometry.fieldHeight / 2)
  return { inset: geometry.inset, center, fontSize }
}

/**
 * The presentation that moves a label laid out at `anchor` to `pose`, for a transform origin at
 * the inline start of the label's vertical center. `x` is physical: negative in right-to-left.
 */
export function floatingLabelOffset(
  anchor: Readonly<FloatingLabelPose>,
  pose: Readonly<FloatingLabelPose>,
  rtl = false,
) {
  const x = pose.inset - anchor.inset
  return {
    x: rtl ? -x : x,
    y: pose.center - anchor.center,
    scale: anchor.fontSize > 0 ? pose.fontSize / anchor.fontSize : 1,
  }
}

/** The ring of a focused field arrives from just inside its border. */
export function focusRingPose(focused: boolean) {
  return { opacity: focused ? 1 : 0, scale: focused ? 1 : 0.97 }
}
