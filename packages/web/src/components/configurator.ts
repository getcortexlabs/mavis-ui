import { prefersReducedMotion } from '../reduced-reading.js'
import { createConfiguratorControls } from '@getcortexlabs/mavis-core/vue'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MInput } from './MInput.js'
import { MChip } from './MChip.js'
import { MCheckbox } from './MCheckbox.js'
import { MSheet } from './MSheet.js'
import { FieldMessage } from './FieldMessage.js'
import { MBox, MColumn, MRow } from './layout.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

export const { MNumberInput, MMultiSelect } = createConfiguratorControls(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Input: MInput,
    Chip: MChip,
    Checkbox: MCheckbox,
    Sheet: MSheet,
    FieldMessage,
    focusTrigger: (component) =>
      (component as { $el?: HTMLElement } | undefined)?.$el?.focus({ preventScroll: true }),
    reduced: prefersReducedMotion,
  },
  'web',
)
