import {
  computed,
  defineComponent,
  inject,
  provide,
  type InjectionKey,
  type Ref,
} from 'nativescript-vue'
import { viewAttrs } from '@getcortexlabs/mavis-core/vue'
import type { EventData, Page, View } from '@nativescript/core'

const focusedViews = new WeakMap<Page, WeakRef<View>>()
export const focusedView = (page: Page) => focusedViews.get(page)?.deref()

const actionChildren: InjectionKey<Readonly<Ref<boolean>>> = Symbol('mavis.actionChildren')

/** A logical provider: it adds no native view or spacing to the card. */
export const ActionChildren = defineComponent({
  props: { hidden: Boolean },
  setup(props, { slots }) {
    const parent = inject(actionChildren, undefined)
    provide(
      actionChildren,
      computed(() => Boolean(parent?.value || props.hidden)),
    )
    return () => slots.default?.()
  },
})

export function useNativeViewAttrs(props: {
  id?: string
  accessibilityLabel?: string
  accessibilityHidden?: boolean
}) {
  const parent = inject(actionChildren, undefined)
  return () => ({
    ...viewAttrs({
      id: props.id,
      accessibilityLabel: props.accessibilityLabel,
      accessibilityHidden: props.accessibilityHidden,
    }),
    accessibilityHidden: parent
      ? Boolean(parent.value || props.accessibilityHidden)
      : props.accessibilityHidden,
    onAccessibilityFocus(event: EventData) {
      const view = event.object as View
      if (view.page) focusedViews.set(view.page, new WeakRef(view))
    },
  })
}

// NS Core derives selected from checked, but its iOS choice branch skips disabled.
// Add the trait after Vue has finished writing the role, state and enabled flag.
declare const UIAccessibilityTraitNotEnabled: number
export function syncChoiceTraits(view: View | undefined) {
  if (!view?.ios || typeof UIAccessibilityTraitNotEnabled === 'undefined') return
  const traits = Number(view.ios.accessibilityTraits)
  const mask = UIAccessibilityTraitNotEnabled
  const disabled = (traits & mask) !== 0
  if (disabled === !view.isEnabled) return
  // UIKit traits are 64-bit. Preserve higher bits when toggling the low flag.
  view.ios.accessibilityTraits = traits + (view.isEnabled ? -mask : mask)
}
