import { createWorkflows } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MIcon } from './MIcon.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { FieldMessage } from './FieldMessage.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout, sharedLayout } from '../features/layout.js'

installMotionFeatures([layout, sharedLayout])

/** Restore only a focus lost because pagination removed/disabled its own action. */
function preserveFocus(root: unknown) {
  const element = (root as { $el?: HTMLElement } | undefined)?.$el
  const previous = element?.ownerDocument.activeElement as HTMLButtonElement | null
  if (!element || !previous || !element.contains(previous)) return
  return (currentId: string, loading: boolean) => {
    if (loading) return
    const document = element.ownerDocument
    if (
      element.isConnected &&
      (document.activeElement === document.body || document.activeElement === previous) &&
      (!previous.isConnected || previous.disabled)
    ) {
      const target = document.getElementById(currentId)
      if (target && element.contains(target)) target.focus({ preventScroll: true })
    }
  }
}

/** A focused action must stay in place throughout a page-window change. */
function holdsFocus(root: unknown) {
  const element = (root as { $el?: HTMLElement } | undefined)?.$el
  const active = element?.ownerDocument.activeElement
  return !!element && !!active && element.contains(active)
}

export const { MFormGroup, MFormErrors, MSteps, MPagination } = createWorkflows(
  {
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Box: MBox,
    Icon: MIcon,
    FieldMessage,
    preserveFocus,
    holdsFocus,
  },
  'web',
)
