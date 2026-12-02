import { defineComponent, h } from 'vue'
import type { AppKitContext, XamlContext } from './context'

/** The part of the gallery that shows the charts family. */
export const Section = defineComponent({
  name: 'ChartsSection',
  setup: () => () => h('view', { identifier: 'charts-section', direction: 'column', gap: 16 }),
})

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(_context: AppKitContext) {}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(_context: XamlContext) {}
