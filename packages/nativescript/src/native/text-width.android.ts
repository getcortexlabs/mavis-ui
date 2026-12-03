import { Utils, type View } from '@nativescript/core'

interface TextView {
  getPaint(): { measureText(text: string): number }
}

/** The width of the widest of these words in the font of a text view, in DIPs. */
export function widestWord(view: View, words: readonly string[]): number | undefined {
  const text = (view as unknown as { nativeTextViewProtected?: TextView }).nativeTextViewProtected
  if (!text) return
  const paint = text.getPaint()
  let widest = 0
  for (const word of words) widest = Math.max(widest, paint.measureText(word))
  return Math.ceil(Utils.layout.toDeviceIndependentPixels(widest))
}
