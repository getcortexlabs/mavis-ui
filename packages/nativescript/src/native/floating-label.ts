import type { View } from '@nativescript/core'
import { animate } from '@rafaelaugusto/jolt'

export interface FloatingLabelOffset {
  x: number
  y: number
  scale: number
}

/** Places a floating label at once, or carries it there with Jolt; returns a stop handle. */
export function moveFloatingLabel(
  view: View,
  offset: FloatingLabelOffset,
  transition?: Parameters<typeof animate>[2],
) {
  if (!transition) {
    Object.assign(view, {
      translateX: offset.x,
      translateY: offset.y,
      scaleX: offset.scale,
      scaleY: offset.scale,
    })
    return undefined
  }
  const playback = animate(view, offset, transition)
  return { stop: () => playback.stop(), finished: playback.finished }
}
