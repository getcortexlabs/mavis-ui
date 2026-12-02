import { defineComponent, h } from 'vue'
import type { AppKitContext, XamlContext } from './context'

/** The part of the gallery that shows the media family. */
export const Section = defineComponent({
  name: 'MediaSection',
  setup: () => () => h('view', { identifier: 'media-section', direction: 'column', gap: 16 }),
})

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(_context: AppKitContext) {}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(_context: XamlContext) {}
