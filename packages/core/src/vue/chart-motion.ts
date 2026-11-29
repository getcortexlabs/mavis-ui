import { getCurrentInstance, ref, watch } from '@vue/runtime-core'

export interface ChartSight {
  visible: boolean
  reduced: boolean
}

/**
 * @internal The first time a chart is seen. A client render starts undrawn and enters once in
 * view; hydrated markup stays drawn unless it starts out of view. It never replays: data,
 * selection, size and theme changes use their own motion. Only decoration waits; text,
 * values and announcements are complete from the first render.
 */
export function useChartEntrance(animated: () => boolean) {
  const hydrating = Boolean(getCurrentInstance()?.vnode.el)
  let settled = !animated(),
    armed = hydrating
  const revealed = ref(hydrating || settled)
  const state = { revealed, play: false }
  function finish(play: boolean) {
    settled = true
    state.play = play
    revealed.value = true
  }
  watch(animated, (value) => {
    if (!value && !settled) finish(false)
  })
  return Object.assign(state, {
    sight(next: ChartSight) {
      if (settled) return
      if (next.reduced || !animated()) finish(false)
      else if (next.visible) finish(!revealed.value)
      else if (armed) {
        armed = false
        revealed.value = false
      }
    },
  })
}
