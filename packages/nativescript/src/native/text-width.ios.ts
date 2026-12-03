import type { View } from '@nativescript/core'

declare const NSString: { stringWithString(text: string): Measurable }
declare const NSDictionary: { dictionaryWithObjectForKey(value: unknown, key: string): unknown }
declare const NSFontAttributeName: string
interface Measurable {
  sizeWithAttributes(attributes: unknown): { width: number }
}

/** The width of the widest of these words in the font of a text view, in DIPs. */
export function widestWord(view: View, words: readonly string[]): number | undefined {
  const font = (view as unknown as { nativeTextViewProtected?: { font?: unknown } })
    .nativeTextViewProtected?.font
  if (!font) return
  const attributes = NSDictionary.dictionaryWithObjectForKey(font, NSFontAttributeName)
  let widest = 0
  for (const word of words)
    widest = Math.max(widest, NSString.stringWithString(word).sizeWithAttributes(attributes).width)
  return Math.ceil(widest)
}
