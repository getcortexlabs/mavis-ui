import {
  defineComponent,
  h,
  inject,
  markRaw,
  mergeProps,
  onMounted,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  onScopeDispose,
  ref,
  watch,
} from 'vue'
import {
  createDashboardShape,
  createDonutChart,
  createSparkline,
  createDashboardEffects,
  createKanban,
  dashboardShapeProps,
  dashboardEnvironmentProps,
  dashboardPlotProps,
  kanbanRegistryKey,
  kanbanZoneProps,
  kanbanDragProps,
  useMavisTheme,
  type KanbanRegistry,
} from '@getcortexlabs/mavis-core/vue'
import { dragMotion } from '@getcortexlabs/mavis-core'
import { listTransferOptions, listTransferScroll, type WebRuntime } from '@rafaelaugusto/jolt/web'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { MBox, MColumn, MRow } from './layout.js'
import { useMotionContext } from '../motion-context.js'
import { useConnectedMotion } from '../connected-motion.js'
import { followReducedMotion } from '../reduced-motion.js'
import { MStack } from './MStack.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MNumberFlow } from './interactive.js'
import { MMenu } from './navigation.js'
import { ChartSight } from './ChartSight.js'
import { dropZones } from '@rafaelaugusto/jolt/web/gestures'
import { animateLayout } from '@rafaelaugusto/jolt/web/layout'
import { installMotionFeatures } from '../motion-features.js'
import { particles, shapes } from '../features/effects.js'
import { gradient } from '../features/paint.js'
import { values } from '../features/values.js'

installMotionFeatures([gradient, particles, shapes, values])

const Fallback = defineComponent({
  props: { ...dashboardShapeProps, hidden: Boolean },
  setup(props) {
    return () =>
      h(
        'svg',
        {
          viewBox: props.viewBox.join(' '),
          preserveAspectRatio: 'none',
          'aria-hidden': true,
          focusable: false,
          style: {
            display: 'block',
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            visibility: props.hidden ? 'hidden' : undefined,
            opacity: props.quiet ? 0.35 : undefined,
            transform:
              props.pull[0] || props.pull[1]
                ? `translate(${props.pull[0]}px, ${props.pull[1]}px)`
                : undefined,
          },
        },
        [
          h('path', {
            d: props.d,
            fill: 'none',
            stroke: props.color,
            'stroke-width': props.strokeWidth,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            pathLength: 1,
            'stroke-dasharray': `${Math.max(0, props.end - props.start)} 1`,
            'stroke-dashoffset': -props.start,
          }),
        ],
      )
  },
})
const Environment = defineComponent({
  inheritAttrs: false,
  props: dashboardEnvironmentProps,
  emits: ['environment'],
  setup(_props, { attrs, slots, emit }) {
    const root = ref<HTMLElement>()
    let attached = false,
      visible = true,
      follow: ReturnType<typeof followReducedMotion> | undefined,
      observer: IntersectionObserver | undefined
    const context = useMotionContext()
    function update() {
      emit('environment', {
        reduced: follow?.reduced ?? true,
        paused: !attached || document.hidden || !visible,
      })
    }
    function connect() {
      if (attached || !root.value) return
      attached = true
      follow = followReducedMotion(context, root.value.ownerDocument, update)
      document.addEventListener('visibilitychange', update)
      observer = new IntersectionObserver(([entry]) => {
        const next = entry?.isIntersecting ?? false
        if (next !== visible) {
          visible = next
          update()
        }
      })
      observer.observe(root.value)
      update()
    }
    function disconnect() {
      attached = false
      follow?.release()
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
      update()
    }
    onMounted(connect)
    onActivated(connect)
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)
    return () =>
      h(
        'div',
        mergeProps(attrs, { ref: root, style: { minWidth: 0, width: '100%' } }),
        slots.default?.(),
      )
  },
})
const Zone = defineComponent({
  inheritAttrs: false,
  props: kanbanZoneProps,
  setup(props, { attrs, slots }) {
    const registry = inject(kanbanRegistryKey)! as KanbanRegistry<HTMLElement>,
      root = ref<HTMLElement>()
    function scrollPort() {
      const view = root.value
      if (!props.scrollHeight || !view) {
        registry.scrollPorts.delete(props.column)
        return
      }
      registry.scrollPorts.set(props.column, {
        ...listTransferScroll(view),
        offset: () => view.scrollTop,
      })
    }
    watch(
      () => props.scrollHeight,
      () => {
        scrollPort()
        registry.revision.value++
      },
    )
    onMounted(() => {
      scrollPort()
      registry.zones.set(props.column, root.value!)
      registry.revision.value++
    })
    onBeforeUnmount(() => {
      registry.scrollPorts.delete(props.column)
      registry.zones.delete(props.column)
      registry.revision.value++
    })
    return () =>
      h(
        'div',
        mergeProps(attrs, {
          ref: root,
          'data-kanban-column': props.column,
          style: {
            position: 'relative',
            zIndex: props.raised ? 20 : undefined,
            height: props.scrollHeight && props.scrollHeight + 'px',
            overflowY: props.scrollHeight ? 'auto' : undefined,
            overflowAnchor: props.scrollHeight ? 'none' : undefined,
          },
        }),
        slots.default?.(),
      )
  },
})
const Drag = defineComponent({
  inheritAttrs: false,
  props: kanbanDragProps,
  setup(props, { attrs, slots }) {
    const registry = inject(kanbanRegistryKey)! as KanbanRegistry<HTMLElement>,
      root = ref<HTMLElement>(),
      surface = markRaw(createMotionSurface()),
      dragging = ref(false),
      { theme } = useMavisTheme()
    let runtime: WebRuntime | undefined,
      zones: ReturnType<typeof dropZones> | undefined,
      live = false
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        cancel()
      }
    }
    // Jolt cancels on these and leaves the card where it was; the board brings it back.
    const interrupted = () => {
      if (live) cancel()
    }
    const scrolled = (event: Event) => {
      const scroller = event.composedPath()[0]
      if (
        scroller === document ||
        scroller === window ||
        (scroller instanceof Element && root.value && scroller.contains(root.value))
      )
        interrupted()
    }
    function watchInput(on: boolean) {
      const listen = on ? 'addEventListener' : 'removeEventListener'
      window[listen]('keydown', escape as EventListener)
      window[listen]('blur', interrupted)
      window[listen]('resize', interrupted)
      window[listen]('scroll', scrolled, true)
      document[listen]('visibilitychange', interrupted)
    }
    let lower: (() => void) | undefined
    function lift(source: HTMLElement) {
      const row = root.value
      const column = row?.closest<HTMLElement>('[data-kanban-column]')
      if (
        !row ||
        !column ||
        !registry.scrollPorts.has(column.dataset.kanbanColumn!) ||
        typeof source.showPopover !== 'function'
      )
        return
      // A sibling column's scrollport clips normal descendants. The top layer keeps
      // this same card, including Jolt's captured pointer and the application's DOM.
      const bounds = row.getBoundingClientRect()
      const paint = getComputedStyle(source)
      const declarations: Record<string, string> = {
        position: 'fixed',
        inset: 'auto',
        left: bounds.left + 'px',
        top: bounds.top + 'px',
        width: bounds.width + 'px',
        height: bounds.height + 'px',
        margin: '0',
        padding: paint.padding,
        border: paint.border,
        'background-color': paint.backgroundColor,
        color: paint.color,
        overflow: 'visible',
        'box-sizing': 'border-box',
      }
      const saved = new Map(
        Object.keys(declarations).map((key) => [key, source.style.getPropertyValue(key)]),
      )
      const height = row.style.height
      row.style.height = bounds.height + 'px'
      for (const [key, value] of Object.entries(declarations)) source.style.setProperty(key, value)
      source.setAttribute('popover', 'manual')
      source.showPopover()
      lower = () => {
        if (source.matches(':popover-open')) source.hidePopover()
        source.removeAttribute('popover')
        for (const [key, value] of saved) source.style.setProperty(key, value)
        row.style.height = height
        lower = undefined
      }
    }
    function settle() {
      if (live) watchInput(false)
      lower?.()
      live = false
      dragging.value = false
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
      if (runtime?.reducedMotion() !== false) return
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
    function attach(handle: HTMLElement) {
      if (live) return
      release()
      const source = root.value?.firstElementChild
      if (!runtime || !(source instanceof HTMLElement)) return
      const targets = registry.targets(props.cardId)
      if (!targets.length) return
      try {
        zones = dropZones(runtime, source, {
          targets,
          drag: { handle, snap: [0] },
          onMove({ id, bounds }) {
            if (!live) {
              if (!registry.begin(props.cardId, cancel)) {
                zones?.cancel()
                return
              }
              live = true
              dragging.value = true
              lift(source)
              watchInput(true)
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
            // Jolt starts its return after this callback; without motion the card goes back at once.
            else
              queueMicrotask(() => {
                zones?.cancel()
                rest(false)
              })
          },
        })
      } catch {
        zones = undefined
      }
    }
    useConnectedMotion(root, useMotionContext(), (owner) => {
      runtime = owner
      return () => {
        cancelImmediately()
        release()
        runtime = undefined
      }
    })
    onMounted(() => {
      // A card still gliding after a layout change is placed where it comes to rest.
      registry.cards.set(props.cardId, () => {
        const row = root.value
        if (!row) return
        const box = row.getBoundingClientRect(),
          own = new DOMMatrixReadOnly(getComputedStyle(row).transform)
        return { x: box.x - own.m41, y: box.y - own.m42, width: box.width, height: box.height }
      })
      registry.focus.set(props.cardId, () =>
        root.value
          ?.querySelector<HTMLElement>('button:not(:disabled)')
          ?.focus({ preventScroll: true }),
      )
    })
    onBeforeUnmount(() => {
      cancelImmediately()
      registry.cards.delete(props.cardId)
      registry.focus.delete(props.cardId)
    })
    onDeactivated(cancelImmediately)
    onScopeDispose(
      surface.use(() => {
        rest(false)
        return cancelImmediately
      }),
    )
    watch(
      () => props.disabled,
      (value) => {
        if (!value) return
        cancel()
        release()
      },
    )
    return () =>
      h(
        'div',
        mergeProps(attrs, {
          ref: root,
          'data-kanban-card': props.cardId,
          style: { position: 'relative', zIndex: dragging.value ? 20 : undefined },
          onPointerdownCapture: (e: PointerEvent) => {
            const handle =
              e.target instanceof Element ? e.target.closest('[data-kanban-handle]') : null
            if (
              !(handle instanceof HTMLElement) ||
              props.disabled ||
              e.button !== 0 ||
              !e.isPrimary
            )
              return
            handle.focus({ preventScroll: true })
            attach(handle)
          },
        }),
        [
          h(MBox, { motionSurface: surface }, () =>
            h(MColumn, { gap: 'xs' }, () => [
              h(
                'button',
                {
                  type: 'button',
                  disabled: props.disabled,
                  'aria-label': props.label,
                  'data-kanban-handle': props.cardId,
                  style: {
                    touchAction: 'none',
                    cursor: props.disabled ? 'default' : dragging.value ? 'grabbing' : 'grab',
                    minHeight: '36px',
                    width: '100%',
                    borderRadius: '8px',
                    color: 'inherit',
                    background: 'transparent',
                    border: '0',
                    opacity: props.disabled ? 0.4 : 0.65,
                  },
                  onLostpointercapture: interrupted,
                  // Safari moves focus to the page on mouse down; the grip keeps it for the arrow keys.
                  onMousedown: (e: MouseEvent) => e.preventDefault(),
                  onKeydown: (e: KeyboardEvent) => {
                    const direction = (
                      {
                        ArrowUp: 'up',
                        ArrowDown: 'down',
                        ArrowLeft: 'left',
                        ArrowRight: 'right',
                      } as const
                    )[e.key as 'ArrowUp']
                    if (direction && !props.disabled) {
                      e.preventDefault()
                      registry.keyboard(props.cardId, direction)
                    }
                  },
                },
                '⠿',
              ),
              ...(slots.default?.() ?? []),
            ]),
          ),
        ],
      )
  },
})
const Plot = defineComponent({
  inheritAttrs: false,
  props: dashboardPlotProps,
  emits: ['width'],
  setup(props, { attrs, slots, emit }) {
    const root = ref<HTMLElement>()
    let observer: ResizeObserver | undefined
    function connect() {
      if (observer || !root.value) return
      const measure = () => emit('width', root.value?.clientWidth ?? 0)
      observer = new ResizeObserver(measure)
      observer.observe(root.value)
      measure()
    }
    function disconnect() {
      observer?.disconnect()
      observer = undefined
    }
    onMounted(connect)
    onActivated(connect)
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)
    return () =>
      h(
        'div',
        mergeProps(attrs, {
          ref: root,
          'data-sparkline-plot': '',
          style: {
            height: props.height + 'px',
            width: '100%',
            minWidth: 0,
            minHeight: 0,
            display: 'grid',
            position: 'relative',
            overflow: 'hidden',
          },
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
  Shape: createDashboardShape(MBox, Fallback, 'web'),
  Environment,
  Plot,
  Sight: ChartSight,
}
export const MDonutChart = createDonutChart(ui, 'web')
export const MSparkline = createSparkline(ui, 'web')
export const { MGradientBackground, MParticleField, MConfetti } = createDashboardEffects(ui, 'web')
export const MKanban = createKanban({ ...ui, Zone, Drag, Menu: MMenu }, 'web', listTransferOptions)
