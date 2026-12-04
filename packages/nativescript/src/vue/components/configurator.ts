import { reducedMotion } from '@rafaelaugusto/jolt'
import { Utils, type View } from '@nativescript/core'
import { createConfiguratorControls } from '@getcortexlabs/mavis-core/vue'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MInput } from './MInput.js'
import { MChip } from './MChip.js'
import { MCheckbox } from './MCheckbox.js'
import { MSheet } from './MSheet.js'
import { FieldMessage } from './FieldMessage.js'
import { MBox, MColumn, MRow } from './layout.js'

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
    focusTrigger: (component) => {
      Utils.dismissKeyboard()
      ;(component as { $el?: { nativeView?: View } } | undefined)?.$el?.nativeView?.focus()
    },
    reduced: () => reducedMotion(),
  },
  'native',
)
