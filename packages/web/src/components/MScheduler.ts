import { createScheduler } from '@getcortexlabs/mavis-core/vue'
import { civilDate, type SchedulerClock } from '@getcortexlabs/mavis-core'
import { MBox, MColumn, MRow } from './layout.js'
import { MStack } from './MStack.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { TextButton } from './MButton.js'

import { Host } from './advanced-host.js'
import { Cell } from './advanced-measure.js'
import { Canvas, Scroll } from './advanced-canvas.js'
import { Gesture } from './advanced-gesture.js'
const formats = new Map<string, Intl.DateTimeFormat>()
export const schedulerClock: SchedulerClock = {
  parts(instant, timeZone) {
    let format = formats.get(timeZone)
    if (!format) {
      format = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
      if (formats.size >= 32) formats.clear()
      formats.set(timeZone, format)
    }
    const parts = Object.fromEntries(format.formatToParts(instant).map((p) => [p.type, p.value]))
    return {
      date: civilDate(`${parts.year!.padStart(4, '0')}-${parts.month}-${parts.day}`),
      minute: Number(parts.hour) * 60 + Number(parts.minute),
    }
  },
}
export const MScheduler = createScheduler(
  {
    Box: MBox,
    Button: TextButton,
    Canvas,
    Card: MCard,
    Cell,
    Column: MColumn,
    Gesture,
    Host,
    Row: MRow,
    Scroll,
    Stack: MStack,
    Text: MText,
  },
  'web',
  schedulerClock,
)
