import { createMasonry } from '@getcortexlabs/mavis-core/vue'
import { MBox } from './layout.js'
import { MText } from './MText.js'
import { ChartSight } from './ChartSight.js'

import { Host } from './advanced-host.js'
import { Cell, Measure } from './advanced-measure.js'
import { Canvas } from './advanced-canvas.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

export const MMasonry = createMasonry(
  { Box: MBox, Canvas, Cell, Host, Measure, Sight: ChartSight, Text: MText },
  'web',
)
