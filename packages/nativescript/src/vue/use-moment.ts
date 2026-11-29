import { onBeforeUnmount, watch, type Ref } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { animate } from '@rafaelaugusto/jolt'
import { momentMotion, type MavisTheme, type MomentMotion } from '@getcortexlabs/mavis-core'

/**
 * One expressive moment on a private native view whenever its source changes. Spread the
 * returned handlers on the view; unload stops the playback and forgets the view.
 */
export function useViewMoment<T>(
  source: () => T,
  theme: Readonly<Ref<Readonly<MavisTheme>>>,
  pick: MomentMotion | ((value: T, previous: T) => MomentMotion | false | undefined) = 'bump',
  appear?: MomentMotion,
) {
  let target: View | undefined
  let playback: ReturnType<typeof animate> | undefined
  function play(kind: MomentMotion) {
    if (!target?.isLoaded) return
    const { keyframes, transition } = momentMotion(theme.value, kind)
    const previous = playback
    playback = animate(target, keyframes, transition)
    previous?.stop()
  }
  function unload() {
    playback?.stop()
    playback = undefined
    target = undefined
  }
  watch(
    source,
    (value, previous) => {
      const kind = typeof pick === 'function' ? pick(value, previous) : pick
      if (kind) play(kind)
    },
    { flush: 'post' },
  )
  onBeforeUnmount(unload)
  return {
    play,
    handlers: {
      onLoaded: (event: EventData) => {
        unload()
        target = event.object as View
        if (appear) play(appear)
      },
      onUnloaded: unload,
    },
  }
}
