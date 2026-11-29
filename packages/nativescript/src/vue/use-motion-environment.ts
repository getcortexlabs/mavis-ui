import { onBeforeUnmount, onDeactivated, reactive } from 'nativescript-vue'
import { Application } from '@nativescript/core'
import { onReducedMotion, reducedMotion } from '@rafaelaugusto/jolt'

/** Whether decorative loops may run: loaded, in the foreground and without reduced motion. */
export function useMotionEnvironment() {
  const state = reactive({ reduced: true, paused: true })
  let attached = false
  let suspended = false
  let release = () => {}
  const update = () => {
    state.reduced = reducedMotion()
    state.paused = !attached || suspended
  }
  const suspend = () => {
    suspended = true
    update()
  }
  const resume = () => {
    suspended = false
    update()
  }
  function detach() {
    if (!attached) return
    attached = false
    release()
    release = () => {}
    Application.off(Application.suspendEvent, suspend)
    Application.off(Application.resumeEvent, resume)
    update()
  }
  function attach() {
    if (attached) return
    attached = true
    suspended = Application.suspended
    release = onReducedMotion(update)
    Application.on(Application.suspendEvent, suspend)
    Application.on(Application.resumeEvent, resume)
    update()
  }
  onBeforeUnmount(detach)
  onDeactivated(detach)
  return { state, handlers: { onLoaded: attach, onUnloaded: detach } }
}
