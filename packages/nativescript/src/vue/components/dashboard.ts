import {
  defineComponent,
  h,
  inject,
  markRaw,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onDeactivated,
  onScopeDispose,
  watch,
} from 'nativescript-vue'
import {
  Application,
  isAndroid,
  ScrollView,
  Utils,
  type View,
  type EventData,
  type TouchGestureEventData,
} from '@nativescript/core'
import { notifyAccessibilityLayout } from '../../native/accessibility-layout'
import {
  dropZones,
  listTransferOptions,
  listTransferScroll,
  reducedMotion,
  onReducedMotion,
  type DropZones,
} from '@rafaelaugusto/jolt'
import {
  createDashboardShape,
  createDonutChart,
  createSparkline,
  createDashboardEffects,
  createKanban,
  dashboardEnvironmentProps,
  dashboardPlotProps,
  kanbanRegistryKey,
  kanbanZoneProps,
  kanbanDragProps,
  useLayoutShrink,
  useMavisTheme,
  type KanbanRegistry,
} from '@getcortexlabs/mavis-core/vue'
import { dragMotion } from '@getcortexlabs/mavis-core'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { MBox, MColumn, MRow } from './layout.js'
import { MStack } from './MStack.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MNumberFlow } from './interactive.js'
import { MMenu } from './navigation.js'
import { ChartSight } from './ChartSight.js'

const Fallback = defineComponent({
  setup: () => () => h('GridLayout', { accessible: false, isUserInteractionEnabled: false }),
})
const Environment = defineComponent({
  inheritAttrs: false,
  props: dashboardEnvironmentProps,
  emits: ['environment'],
  setup(_props, { attrs, slots, emit }) {
    let attached = false,
      suspended = false,
      release = () => {}
    const update = () =>
      emit('environment', { reduced: reducedMotion(), paused: !attached || suspended })
    const suspend = () => {
        suspended = true
        update()
      },
      resume = () => {
        suspended = false
        update()
      }
    function detach() {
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
      release = onReducedMotion(update)
      Application.on(Application.suspendEvent, suspend)
      Application.on(Application.resumeEvent, resume)
      update()
    }
    onBeforeUnmount(detach)
    onDeactivated(detach)
    // The effect inside owns the height. A box measures its content under AT_MOST,
    // and top alignment prevents Core from stretching it to an exact parent height.
    return () =>
      h(
        'MavisBox',
        mergeProps(attrs, {
          width: '100%',
          verticalAlignment: 'top',
          onLoaded: attach,
          onUnloaded: detach,
        }),
        slots.default?.(),
      )
  },
})
function rect(view?: View) {
  if (!view?.isLoaded) return
  const p = view.getLocationInWindow(),
    size = view.getActualSize()
  if (!p) return
  // Android reports a card still gliding after a layout change where it is drawn; place it
  // where it comes to rest. iOS reads the model layer, which already holds the resting frame.
  const native = isAndroid
    ? (view.android as { getTranslationX(): number; getTranslationY(): number } | undefined)
    : undefined
  return {
    x: p.x - (native ? Utils.layout.toDeviceIndependentPixels(native.getTranslationX()) : 0),
    y: p.y - (native ? Utils.layout.toDeviceIndependentPixels(native.getTranslationY()) : 0),
    ...size,
  }
}
// Temporarily let the held card paint past its rounded or scrolling column.
function liftKanbanCard(source: View, columns: readonly View[]) {
  const column = columns.find((zone) => {
    for (let view: View | undefined = source; view; view = view.parent as View | undefined)
      if (view === zone) return true
    return false
  })
  if (!column?.parent) return () => {}
  return unclip(source, false, column.parent as View)
}
/** Nothing from `view` (or its parent) up to `limit` clips the views drawn inside it. */
function unclip(view: View, self: boolean, limit: View) {
  const restore: (() => void)[] = []
  if (!view.isLoaded) return () => {}
  const outer = limit.nativeViewProtected
  if (isAndroid) {
    for (
      let group = self ? view.android : view.android.getParent();
      group && group.getClipChildren;
      group = group.getParent()
    ) {
      const children = group.getClipChildren(),
        padding = group.getClipToPadding(),
        outline = group.getClipToOutline()
      group.setClipChildren(false)
      group.setClipToPadding(false)
      group.setClipToOutline(false)
      const parent = group
      restore.push(() => {
        parent.setClipChildren(children)
        parent.setClipToPadding(padding)
        parent.setClipToOutline(outline)
      })
      if (group === outer) break
    }
  } else {
    type ClipView = { clipsToBounds: boolean; superview?: ClipView }
    for (
      let parent: ClipView | undefined = self ? view.ios : (view.ios as ClipView).superview;
      parent;
      parent = parent.superview
    ) {
      const current = parent,
        clips = parent.clipsToBounds
      // Setting NativeScript clipToBounds=false still clips backgrounds with
      // rounded corners and UIScrollView. Apply the override to the actual view.
      current.clipsToBounds = false
      restore.push(() => {
        current.clipsToBounds = clips
      })
      if (current === outer) break
    }
  }
  return () => {
    for (const reset of restore) reset()
  }
}
const Zone = defineComponent({
  inheritAttrs: false,
  props: kanbanZoneProps,
  setup(props, { attrs, slots }) {
    const shrink = useLayoutShrink()
    const registry = inject(kanbanRegistryKey)! as KanbanRegistry<View>
    const leave = () => {
      registry.scrollPorts.delete(props.column)
      registry.unclip.delete(props.column)
      if (registry.zones.delete(props.column)) registry.revision.value++
    }
    onBeforeUnmount(leave)
    return () =>
      h(
        props.scrollHeight ? 'ScrollView' : 'GridLayout',
        mergeProps(attrs, {
          height: props.scrollHeight,
          // Match the Web's equal zero-basis columns only in the horizontal stack.
          width: shrink.value ? 0 : 'auto',
          flexShrink: shrink.value,
          style: { zIndex: props.raised ? 20 : 0 },
          onLoaded: (e: EventData) => {
            const view = e.object as View
            registry.zones.set(props.column, view)
            // Cards gliding after a layout change can start outside the column's rounded box.
            registry.unclip.set(props.column, () => {
              let lane: View | undefined
              view.eachChildView((child) => {
                lane = child
                return false
              })
              // A scrolling column keeps clipping at its viewport.
              const limit = view instanceof ScrollView ? lane : (view.parent as View | undefined)
              return lane && limit ? unclip(lane, true, limit) : () => {}
            })
            if (view instanceof ScrollView) {
              registry.scrollPorts.set(props.column, {
                ...listTransferScroll(view),
                offset: () => view.verticalOffset,
              })
            }
            registry.revision.value++
          },
          onUnloaded: leave,
        }),
        slots.default?.(),
      )
  },
})
const Drag = defineComponent({
  inheritAttrs: false,
  props: kanbanDragProps,
  setup(props, { attrs, slots }) {
    const registry = inject(kanbanRegistryKey)! as KanbanRegistry<View>,
      surface = markRaw(createMotionSurface()),
      { theme } = useMavisTheme()
    let view: View | undefined,
      source: View | undefined,
      grip: View | undefined,
      zones: DropZones | undefined,
      live = false,
      lower: (() => void) | undefined,
      queued = false,
      disposed = false
    function settle() {
      lower?.()
      lower = undefined
      live = false
      Application.off(Application.suspendEvent, cancel)
      if (view) view.style.zIndex = 0
    }
    // Jolt can end a drag on its own (a cancelled touch, a source that went out of sight) and
    // leaves the card where it was; once the touch is over the board brings it back.
    const touched = (e: TouchGestureEventData) => {
      if (isAndroid && !props.disabled && grip) {
        const parent = grip.android?.getParent()
        if (e.action === 'down') parent?.requestDisallowInterceptTouchEvent(true)
        if (e.action === 'up' || e.action === 'cancel')
          parent?.requestDisallowInterceptTouchEvent(false)
      }
      if (e.action !== 'up' && e.action !== 'cancel') return
      setTimeout(() => {
        if (live && !zones?.dragging) cancel()
      })
    }
    function rest(animated: boolean) {
      if (!surface.available) return
      if (animated && props.animated)
        surface.animate({ x: 0, y: 0, scale: 1, rotate: 0 }, dragMotion(theme.value).settle)
      else surface.set({ x: 0, y: 0, scale: 1, rotate: 0 })
    }
    let lean: number | undefined
    function tilt(x: number) {
      const previous = lean
      lean = x
      if (previous === undefined || !surface.available || !props.animated) return
      if (reducedMotion()) return
      const angle = Math.max(-5, Math.min(5, (x - previous) * 0.6))
      surface.animate({ rotate: angle }, dragMotion(theme.value).lean)
    }
    function cancel() {
      end(true)
    }
    function cancelImmediately() {
      end(false)
    }
    function end(animated: boolean) {
      const was = live
      settle()
      zones?.cancel()
      if (!was) return
      rest(animated)
      registry.finish(props.cardId)
    }
    function release() {
      zones?.dispose()
      zones = undefined
    }
    function attach() {
      if (live) return
      release()
      if (props.disabled || !source?.isLoaded || !grip?.isLoaded) return
      const targets = registry.targets(props.cardId).filter(({ target }) => target.isLoaded)
      if (!targets.length) return
      zones = dropZones(source, {
        targets,
        drag: { handle: grip, snap: [0] },
        onMove({ id, bounds }) {
          if (!live) {
            if (!registry.begin(props.cardId, cancel)) {
              zones?.cancel()
              return
            }
            live = true
            lower = liftKanbanCard(
              source!,
              targets.map(({ target }) => target),
            )
            Application.on(Application.suspendEvent, cancel)
            if (view) view.style.zIndex = 20
            if (surface.available) surface.set({ scale: dragMotion(theme.value).lift })
            lean = undefined
          }
          tilt(bounds.x)
          registry.move(id, bounds)
        },
        onLeave: () => registry.leave(),
        onDrop({ id }) {
          settle()
          rest(false)
          registry.drop(id)
        },
        onReject() {
          settle()
          registry.finish(props.cardId)
          if (!surface.available) return
          if (props.animated)
            surface.animate({ scale: 1, rotate: 0 }, dragMotion(theme.value).settle)
          else
            void Promise.resolve().then(() => {
              zones?.cancel()
              rest(false)
            })
        },
      })
    }
    // Views load parent first, so the columns and the card's own views arrive over one tick.
    function schedule() {
      if (queued || disposed) return
      queued = true
      void nextTick(() => {
        queued = false
        if (!disposed) attach()
      })
    }
    function unload() {
      cancelImmediately()
      release()
    }
    onBeforeUnmount(() => {
      disposed = true
      unload()
      registry.cards.delete(props.cardId)
      registry.focus.delete(props.cardId)
    })
    onDeactivated(cancelImmediately)
    onScopeDispose(
      surface.use(() => {
        // A retained native view can reconnect after its return animation was
        // stopped by unload. Start each presentation at the controlled position.
        rest(false)
        return cancelImmediately
      }),
    )
    watch(() => [registry.revision.value, props.disabled], schedule)
    // A plain GridLayout would take the column's whole height on iOS; a box keeps the card's own.
    return () =>
      h(
        MBox,
        mergeProps(attrs, {
          onLoaded: (e: EventData) => {
            view = e.object as View
            registry.cards.set(props.cardId, () => rect(view))
            registry.focus.set(props.cardId, () => {
              if (view) notifyAccessibilityLayout(view)
            })
          },
          onUnloaded: () => {
            unload()
            view = undefined
            registry.cards.delete(props.cardId)
            registry.focus.delete(props.cardId)
          },
        }),
        () =>
          h(
            MBox,
            {
              motionSurface: surface,
              onLoaded: (e: EventData) => {
                source = e.object as View
                schedule()
              },
              onUnloaded: () => {
                unload()
                source = undefined
              },
            },
            () =>
              h(MColumn, { gap: 'xs' }, () => [
                h(
                  MBox,
                  {
                    height: 36,
                    accessibilityHidden: true,
                    accessibilityLabel: props.label,
                    opacity: props.disabled ? 0.4 : 0.65,
                    onTouch: touched,
                    onLoaded: (e: EventData) => {
                      grip = e.object as View
                      schedule()
                    },
                    onUnloaded: () => {
                      unload()
                      grip = undefined
                    },
                  },
                  () => h(MText, { text: '⠿', textAlignment: 'center' }),
                ),
                ...(slots.default?.() ?? []),
              ]),
          ),
      )
  },
})
const Plot = defineComponent({
  inheritAttrs: false,
  props: dashboardPlotProps,
  emits: ['width'],
  setup(props, { attrs, slots, emit }) {
    const measure = (event: EventData) =>
      emit('width', (event.object as View).getActualSize().width)
    return () =>
      h(
        'GridLayout',
        mergeProps(attrs, {
          height: props.height,
          width: '100%',
          clipToBounds: true,
          accessible: false,
          isUserInteractionEnabled: false,
          onLoaded: measure,
          onLayoutChanged: measure,
        }),
        slots.default?.(),
      )
  },
})
const ui = {
  Box: MBox,
  Column: MColumn,
  Row: MRow,
  Stack: MStack,
  Text: MText,
  Button: MButton,
  NumberFlow: MNumberFlow,
  Shape: createDashboardShape(MBox, Fallback, 'native'),
  Environment,
  Plot,
  Sight: ChartSight,
}
export const MDonutChart = createDonutChart(ui, 'native')
export const MSparkline = createSparkline(ui, 'native')
export const { MGradientBackground, MParticleField, MConfetti } = createDashboardEffects(
  ui,
  'native',
)
export const MKanban = createKanban(
  { ...ui, Zone, Drag, Menu: MMenu },
  'native',
  listTransferOptions,
)
