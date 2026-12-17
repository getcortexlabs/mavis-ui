import type { EventData, View } from '@nativescript/core'
import { onBeforeUnmount, watch, type Ref } from 'nativescript-vue'
import type { MavisTheme } from '@getcortexlabs/mavis-core'
import { attachPressFeedback } from '../native/press.js'

export function usePressFeedback(
  enabled: () => boolean,
  theme: Readonly<Ref<MavisTheme>>,
  keyboard?: Readonly<Ref<boolean>>,
  onPressed?: (pressed: boolean) => void,
) {
  let view: View | undefined
  let remove: ReturnType<typeof attachPressFeedback> | undefined

  const release = () => {
    remove?.()
    remove = undefined
  }
  const refresh = () => {
    if (view && enabled()) {
      if (remove) remove.update(theme.value.motion)
      else remove = attachPressFeedback(view, theme.value.motion, onPressed)
    } else release()
  }
  const unloaded = () => {
    release()
    view = undefined
  }
  watch([enabled, () => theme.value.motion], refresh, { flush: 'post' })
  if (keyboard) watch(keyboard, (pressed) => remove?.press(pressed), { flush: 'sync' })
  onBeforeUnmount(unloaded)

  return {
    onLoaded(event: EventData) {
      release()
      view = event.object as View
      refresh()
    },
    onUnloaded: unloaded,
  }
}
