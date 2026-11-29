import type { IconName } from './icon.js'

export type ButtonIconState = 'rest' | 'hover' | 'press'
export interface ButtonIconPose {
  x: number
  y: number
  rotate: number
  scale: number
}

const turning = /^(plus|x|settings|cog|refresh|rotate|repeat|loader)(-|$)/
const part = (name: string, word: string) => new RegExp(`(^|-)${word}(-|$)`).test(name)

/**
 * Where an icon leans while its button is hovered: an arrow travels the way it points, a plus
 * turns, anything else swells. Pure data, so every renderer plays the same gesture.
 */
export function iconGesture(name: IconName | undefined): Partial<ButtonIconPose> {
  if (!name) return {}
  if (/^(send|external-link)(-|$)/.test(name)) return { x: 2, y: -2 }
  if (/^(download|import)(-|$)/.test(name)) return { y: 3 }
  if (/^(upload|share)(-|$)/.test(name)) return { y: -3 }
  const x = part(name, 'right') ? 3 : part(name, 'left') ? -3 : 0
  const y = part(name, 'down') ? 3 : part(name, 'up') ? -3 : 0
  if (x || y) return { ...(x ? { x } : {}), ...(y ? { y } : {}) }
  if (turning.test(name)) return { rotate: 90 }
  return { scale: 1.15 }
}

/** A press carries the hover gesture further; an icon without direction is pressed in instead. */
export function buttonIconPose(name: IconName | undefined, state: ButtonIconState): ButtonIconPose {
  const rest = { x: 0, y: 0, rotate: 0, scale: 1 }
  if (!name || state === 'rest') return rest
  const gesture = iconGesture(name)
  if (state === 'hover') return { ...rest, ...gesture }
  return {
    x: (gesture.x ?? 0) * 2,
    y: (gesture.y ?? 0) * 2,
    rotate: (gesture.rotate ?? 0) * 2,
    scale: gesture.scale ? 0.86 : 1,
  }
}
