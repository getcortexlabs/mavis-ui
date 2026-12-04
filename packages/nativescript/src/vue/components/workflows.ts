import { createWorkflows } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn, MRow } from './layout.js'
import { MIcon } from './MIcon.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { FieldMessage } from './FieldMessage.js'

import { isAndroid, Label, type View } from '@nativescript/core'

function focused(root: View): View | undefined {
  if (isAndroid ? root.android?.isFocused() : root.ios?.isFirstResponder || root.ios?.isFocused)
    return root
  let match: View | undefined
  root.eachChildView((child) => {
    match ??= focused(child)
    return !match
  })
  return match
}
function preserveFocus(instance: unknown) {
  const root = (instance as { $el?: { nativeView?: View } } | undefined)?.$el?.nativeView
  const previous = root && focused(root)
  if (!root || !previous) return
  let observedLoading = false
  let fallback: View | undefined
  return (currentId: string, loading: boolean) => {
    const page = root.page
    if (
      !root.isLoaded ||
      !page ||
      page.frame?.currentPage !== page ||
      (!isAndroid && page.ios?.presentedViewController)
    )
      return
    const active = focused(page)
    if (loading) {
      // Android may focus a passive text label when disabling the focused page.
      // Only reclaim that same fallback; a later user-selected control wins.
      if (
        !observedLoading &&
        active instanceof Label &&
        (!active.accessibilityRole ||
          active.accessibilityRole === 'text' ||
          active.accessibilityRole === 'header')
      )
        fallback = active
      observedLoading = true
      return
    }
    if (
      (!observedLoading && previous.isLoaded && previous.isEnabled) ||
      (active && active !== previous && active !== fallback)
    )
      return
    const target = root.getViewById<View>(currentId)
    if (target?.isEnabled && !target.focus() && isAndroid) target.android?.requestFocusFromTouch()
  }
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
  },
  'native',
)
