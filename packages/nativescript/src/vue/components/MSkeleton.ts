import { defineComponent, h, mergeProps, onBeforeUnmount, ref, watch } from 'nativescript-vue'
import { Application, type EventData, type View } from '@nativescript/core'
import { animate, onReducedMotion, reducedMotion, set } from '@rafaelaugusto/jolt'
import { createArrival, skeletonProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { MBox, MColumn } from './layout.js'
import { LoadingDecoration } from './LoadingDecoration.js'

const Arrival = createArrival({ Box: MBox, Column: MColumn })
const cycle = 1600

export const MSkeleton = defineComponent({
  name: 'MSkeleton',
  inheritAttrs: false,
  props: skeletonProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const handed = ref(false)
    let view: View | undefined
    let motion: ReturnType<typeof animate> | undefined
    let pending: ReturnType<typeof setTimeout> | undefined
    let offMotion: (() => void) | undefined
    let suspended = Application.suspended

    function stop() {
      clearTimeout(pending)
      pending = undefined
      motion?.stop()
      motion = undefined
      if (view) set(view, { opacity: 1 })
    }
    function update() {
      if (!view || suspended || !props.animated || reducedMotion()) {
        stop()
        return
      }
      if (motion || pending !== undefined) return
      // Let loaded finish syncing native styles before attaching the opacity animation.
      pending = setTimeout(() => {
        pending = undefined
        if (!view || suspended || !props.animated || reducedMotion()) return
        motion = animate(
          view,
          { opacity: [1, 0.45, 1] },
          { duration: cycle, ease: 'easeInOut', repeat: Infinity, ...wave(view) },
        )
      }, 0)
    }

    function wave(target: View) {
      if (props.effect !== 'wave') return {}
      const origin = target.isLoaded ? target.getLocationInWindow?.() : undefined
      const distance = origin ? origin.y * 0.9 + origin.x * 0.35 : 0
      return { delay: cycle - ((((Date.now() - distance) % cycle) + cycle) % cycle) }
    }
    function suspend() {
      suspended = true
      stop()
    }
    function resume() {
      suspended = false
      update()
    }
    function release() {
      stop()
      offMotion?.()
      offMotion = undefined
      Application.off(Application.suspendEvent, suspend)
      Application.off(Application.resumeEvent, resume)
      view = undefined
    }
    function loaded(event: EventData) {
      release()
      view = event.object as View
      suspended = Application.suspended
      offMotion = onReducedMotion(update)
      Application.on(Application.suspendEvent, suspend)
      Application.on(Application.resumeEvent, resume)
      update()
    }
    watch(() => props.animated, update, { flush: 'post' })
    watch(
      () => props.loading,
      (loading, before) => {
        if (before && !loading) handed.value = true
        else if (loading) handed.value = false
      },
    )
    onBeforeUnmount(release)

    return () =>
      !props.loading
        ? slots.default
          ? h(
              Arrival,
              {
                animated: handed.value,
                index: props.index,
                grow: props.grow,
                shrink: props.shrink,
                style: { alignSelf: 'stretch' },
              },
              slots,
            )
          : null
        : h(
            props.effect === 'shimmer' ? LoadingDecoration : MBox,
            mergeProps(
              {
                style: {
                  alignSelf:
                    props.width === undefined || props.width === 'auto' ? 'stretch' : 'flex-start',
                },
              },
              attrs,
              {
                id: props.id,
                width: props.width,
                height: props.height,
                radius: props.radius,
                grow: props.grow,
                shrink: props.shrink,
                backgroundColor: theme.value.colors.border,
                accessible: false,
                accessibilityHidden: true,
                isUserInteractionEnabled: false,
                ...(props.effect === 'shimmer'
                  ? { kind: 'shimmer', animated: props.animated }
                  : { onLoaded: loaded, onUnloaded: release }),
              },
            ),
          )
  },
})
