import { bottomSheet } from '@rafaelaugusto/jolt/web/scroll-sheet'
import { createSheet } from './components/sheet-view.js'
import { controlSheet } from './sheet-controller.js'

// Explicit opt-in for scroll-only hosts. Importing the regular component preserves automatic
// execution and gesture relations. This entry never loads Jolt's gesture sheet.
const scroll = controlSheet.bind(null, {
  create: (runtime, panel, options) =>
    bottomSheet(runtime, panel, { ...options, execution: 'scroll' }),
})
export const MSheet = /* @__PURE__ */ createSheet(() => scroll)
