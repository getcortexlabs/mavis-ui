import { createHeatmap } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { ChartSight } from './ChartSight.js'
import { installMotionFeatures } from '../motion-features.js'
import { gradient } from '../features/paint.js'

import { Host } from './advanced-host.js'
import { Cell } from './advanced-measure.js'
import { Canvas, Scroll } from './advanced-canvas.js'
installMotionFeatures([gradient])
export const MHeatmap = createHeatmap(
  {
    Box: MBox,
    Button: MButton,
    Canvas,
    Cell,
    Column: MColumn,
    Host,
    Row: MRow,
    Scroll,
    Sight: ChartSight,
    Text: MText,
  },
  'web',
)
