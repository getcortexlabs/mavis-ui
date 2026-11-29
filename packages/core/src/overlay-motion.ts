import { momentStagger, validateMotion } from './motion.js'
import type { PopoverRect } from './popover.js'
import type { MavisTheme } from './theme/types.js'

/**
 * Overlays grow out of the control that opened them and shrink back toward it. The reach
 * follows the theme's press depth, so a theme without press scale only fades.
 */
export function overlayMotion(theme: Readonly<MavisTheme>) {
  const { motion } = theme
  validateMotion(motion)
  const reach = Math.min(0.12, (1 - motion.pressScale) * 3)
  return {
    from: { opacity: 0, scale: 1 - reach },
    enter: {
      type: 'spring' as const,
      duration: Math.round(motion.releaseDuration * 0.8),
      bounce: Math.min(0.3, motion.releaseBounce * 0.6),
    },
    to: { opacity: 0, scale: 1 - reach * 0.6 },
    leave: { type: 'tween' as const, duration: motion.exitDuration, ease: motion.ease },
  }
}

/** The anchor's center, clamped to the panel, in the panel's own coordinates. */
export function overlayOrigin(anchor: PopoverRect, panel: PopoverRect) {
  const clamp = (value: number, size: number) =>
    Number.isFinite(value) ? Math.max(0, Math.min(Math.max(0, size), value)) : size / 2
  return {
    x: clamp(anchor.x + anchor.width / 2 - panel.x, panel.width),
    y: clamp(anchor.y + anchor.height / 2 - panel.y, panel.height),
  }
}

/** The same pivot as fractions of the panel (NativeScript originX/originY). */
export function overlayOriginFraction(anchor: PopoverRect, panel: PopoverRect) {
  const origin = overlayOrigin(anchor, panel)
  return {
    x: panel.width > 0 ? origin.x / panel.width : 0.5,
    y: panel.height > 0 ? origin.y / panel.height : 0.5,
  }
}

/** Menu actions arrive one after another from the trigger's side, briefly. */
export function menuItemMotion(theme: Readonly<MavisTheme>, index: number, above = false) {
  const { motion } = theme
  validateMotion(motion)
  const travel = motion.enterOffset * 0.75 * (above ? 1 : -1)
  return {
    from: { opacity: 0, y: travel },
    to: { opacity: 1, y: 0 },
    transition: {
      type: 'spring' as const,
      duration: Math.round(motion.enterDuration * 2),
      bounce: Math.min(0.25, motion.releaseBounce * 0.5),
      delay: momentStagger(theme, index, 5),
    },
  }
}

/** How long a chosen action stays visible to acknowledge the choice before its menu closes. */
export function menuChoiceHold(theme: Readonly<MavisTheme>, reduced: boolean) {
  validateMotion(theme.motion)
  return reduced ? 0 : Math.round(theme.motion.releaseDuration * 0.3)
}

/**
 * Tooltips sit above or below their trigger, so they lean a few pixels sideways toward the
 * pointer and never over the trigger. `offset` is the pointer's distance from its center.
 */
export function tooltipLean(offset: number, width: number, reach = 4) {
  if (!Number.isFinite(offset) || !Number.isFinite(width) || width <= 0) return 0
  return Math.round(Math.max(-1, Math.min(1, offset / (width / 2))) * reach * 10) / 10
}

/** Whether a released downward drag on a dialog's title asks to dismiss it. */
export function dialogSwipe(y: number, velocity: number) {
  if (!Number.isFinite(y) || !Number.isFinite(velocity) || y <= 0) return false
  return y >= 96 || (y >= 16 && velocity >= 800)
}

/** The sheet handle stretches while it is held and springs back when it is let go. */
export function sheetHandleMotion(theme: Readonly<MavisTheme>, held: boolean) {
  const { motion } = theme
  validateMotion(motion)
  const stretch = 1 + Math.min(0.6, (1 - motion.pressScale) * 15)
  return held
    ? {
        keyframes: { scaleX: stretch },
        transition: { type: 'spring' as const, duration: motion.pressDuration, bounce: 0 },
      }
    : {
        keyframes: { scaleX: 1 },
        transition: {
          type: 'spring' as const,
          duration: motion.releaseDuration,
          bounce: Math.min(0.5, motion.releaseBounce * 1.2),
        },
      }
}
