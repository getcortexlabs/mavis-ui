import { createSheet } from './sheet-view.js'
import type { sheetMotion } from '../sheet-motion.js'

let ready: typeof sheetMotion | undefined
export const MSheet = /* @__PURE__ */ createSheet(
  () => ready ?? import('../sheet-motion.js').then((module) => (ready = module.sheetMotion)),
)
