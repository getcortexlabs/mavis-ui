import {
  computed,
  defineComponent,
  h,
  inject,
  markRaw,
  mergeProps,
  nextTick,
  onScopeDispose,
  ref,
  watch,
} from '@vue/runtime-core'
import {
  createMotionSurface,
  type MotionDrag,
  type MotionPlayback,
  type MotionSurface,
} from '../experimental.js'
import { deckLean, deckReturn } from '../gesture-motion.js'
import {
  deckDecision,
  validateCards,
  type SwipeCard,
  type SwipeDecision,
} from '../creative-controls.js'
import { swipeDeckProps } from './creative-props.js'
import type { CreativeUI } from './creative-controls.js'
import type { ChoiceValue } from '../choice.js'
import { useMavisTheme } from './theme.js'
import { useTouchPrediction } from './touch-prediction.js'
import { componentMotion } from '../motion.js'
import { createComponentRegion } from './component-motion.js'
import { deckDocument, deckDiagnostics, type DeckGraph, type DeckRenderer } from './deck-graph.js'
export { deckDiagnostics, type DeckRenderer } from './deck-graph.js'

export function createSwipeDeck(
  ui: CreativeUI,
  platform: 'web' | 'native',
  renderer?: DeckRenderer,
) {
  return defineComponent({
    name: 'MSwipeDeck',
    inheritAttrs: false,
    props: swipeDeckProps,
    emits: {
      'update:modelValue': (_id: ChoiceValue | null) => true,
      decide: (_event: { item: SwipeCard; decision: SwipeDecision }) => true,
      undo: () => true,
    },
    setup(props, { attrs, slots, emit }) {
      const { theme } = useMavisTheme()
      const predict = useTouchPrediction()
      // A graph follows real contacts. Preserve app opt-in to the prediction-capable session.
      const executor = predict ? undefined : renderer
      const graphReady = ref(!!executor && !executor.prepare)
      const diagnostics = inject(deckDiagnostics, undefined)
      // All graph targets must use one Web runtime, even outside an application region.
      const motionRegion = executor && platform === 'web' ? createComponentRegion() : undefined
      const surface = markRaw(createMotionSurface())
      const stamps: Record<SwipeDecision, MotionSurface> = {
        accept: markRaw(createMotionSurface()),
        reject: markRaw(createMotionSurface()),
      }
      const layers = [markRaw(createMotionSurface()), markRaw(createMotionSurface())]
      const departures: SwipeDecision[] = []
      const busy = ref(false)
      const stampRest = (decision: SwipeDecision) => ({
        opacity: 0,
        scale: 0.8,
        rotate: decision === 'accept' ? -10 : 10,
      })
      const layerRest = (depth: number) => ({ y: depth * 6, scale: 1 })
      for (const decision of ['accept', 'reject'] as const)
        onScopeDispose(stamps[decision].use((owner) => void owner.set(stampRest(decision))))
      layers.forEach((layer, slot) =>
        onScopeDispose(layer.use((owner) => void owner.set(layerRest(slot + 1)))),
      )
      function lean(x: number) {
        if (!props.animated || busy.value) return
        const pose = deckLean(x, props.threshold)
        if (surface.available) surface.set({ rotate: pose.rotate })
        for (const decision of ['accept', 'reject'] as const)
          if (stamps[decision].available)
            stamps[decision].set({
              opacity: pose[decision],
              scale: 0.8 + pose[decision] * 0.2,
              rotate: (decision === 'accept' ? -10 : 10) * (1 - pose[decision] * 0.4),
            })
        const progress = Math.max(pose.accept, pose.reject)
        layers.forEach((layer, slot) => {
          if (layer.available)
            layer.set({ y: (slot + 1 - progress) * 6, scale: 1 + progress * 0.02 * (2 - slot) })
        })
      }
      function rest(animate: boolean) {
        const transition = componentMotion(theme.value, 'selection')
        for (const decision of ['accept', 'reject'] as const)
          if (stamps[decision].available)
            if (animate) stamps[decision].animate(stampRest(decision), transition)
            else stamps[decision].set(stampRest(decision))
        layers.forEach((layer, slot) => {
          if (!layer.available) return
          if (animate) layer.animate(layerRest(slot + 1), transition)
          else layer.set(layerRest(slot + 1))
        })
      }
      const index = computed(() =>
        validateCards(props.items).findIndex((item) => item.id === props.modelValue),
      )
      const item = computed(() => props.items[index.value])
      let graph: DeckGraph | undefined,
        drag: MotionDrag | undefined,
        playback: MotionPlayback | undefined,
        revision = 0
      function reset() {
        revision++
        busy.value = false
        playback?.stop()
        if (surface.available) {
          drag?.cancel()
          if (graph) {
            graph.cancel()
            graph.to('x', 0, { animated: false })
            if (!props.disabled) graph.play()
            surface.set({ y: 0, opacity: 1, scale: 1 })
          } else surface.set({ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 })
          if (!props.disabled) drag?.resume()
        }
      }
      function settle() {
        if (graph) {
          graph.to('x', 0, { animated: props.animated, velocity: 0 })
          return
        }
        if (surface.available) {
          if (props.animated)
            surface.animate({ x: 0, rotate: 0 }, componentMotion(theme.value, 'selection'))
          else surface.set({ x: 0, rotate: 0 })
        }
        rest(props.animated)
      }
      function enter(from: number, to: number) {
        if (!surface.available || !props.animated || from < 0 || to < 0 || from === to) return
        const motion = theme.value.motion
        const spring = {
          type: 'spring' as const,
          duration: motion.releaseDuration * 1.2,
          bounce: Math.min(0.45, motion.releaseBounce),
        }
        const back = to === from - 1 ? deckReturn(departures.pop()) : undefined
        if (to < from && !back) departures.length = 0
        if (back) {
          if (graph) {
            graph.to('x', back.x, { animated: false })
            graph.to('x', 0)
            surface.set({ opacity: 0 })
            surface.animate({ opacity: 1 }, spring)
          } else {
            surface.set({ ...back, opacity: 0 })
            surface.animate({ x: 0, rotate: 0, opacity: 1 }, spring)
          }
        } else if (to === from + 1) {
          surface.set({ scale: 0.94, y: 10 })
          surface.animate({ scale: 1, y: 0 }, spring)
        }
      }
      async function decide(decision: SwipeDecision) {
        const current = item.value
        if (props.disabled || busy.value || !current) return
        busy.value = true
        const token = ++revision,
          next = props.items[index.value + 1]?.id ?? null
        drag?.pause()
        graph?.pause()
        if (surface.available && props.animated) {
          const exit = deckReturn(decision)!
          graph?.to('x', exit.x)
          playback = surface.animate(graph ? { opacity: 0 } : { ...exit, opacity: 0 }, {
            duration: 220,
            ease: 'easeIn',
            ...(platform === 'native'
              ? { haptic: decision === 'accept' ? ('medium' as const) : ('light' as const) }
              : {}),
          })
          await playback.finished
        }
        if (token !== revision || props.disabled || item.value?.id !== current.id) return
        departures.push(decision)
        emit('decide', { item: current, decision })
        emit('update:modelValue', next)
        await nextTick()
        if (token === revision) {
          busy.value = false
          drag?.resume()
          graph?.play()
          settle()
          if (surface.available) surface.set({ opacity: 1 })
        }
      }
      function release(x: number, velocity: number) {
        const token = revision
        const decision = deckDecision(x, velocity, props.threshold)
        void nextTick(() => {
          if (token !== revision || props.disabled || busy.value) return
          if (decision) void decide(decision)
          else if (!graph || !props.animated) settle()
        })
      }
      function stopGraph() {
        graph?.dispose()
        graph = undefined
      }
      // A surface can load before its siblings and unload independently (including KeepAlive).
      // Wait for the entire visible stack and release the binding as soon as any slot leaves.
      const mounted = ref(0)
      for (const slot of [surface, ...layers, stamps.accept, stamps.reject])
        onScopeDispose(
          slot.use(() => {
            mounted.value++
            return () => {
              stopGraph()
              mounted.value++
            }
          }),
        )
      onScopeDispose(
        surface.use((owner) => {
          const cancelLoad = executor?.prepare?.(surface, () => {
            if (!busy.value && !drag?.dragging) graphReady.value = true
          })
          const stop = watch(
            () => [props.disabled, props.threshold, props.animated, graphReady.value],
            () => {
              drag?.dispose()
              drag = undefined
              stopGraph()
              if (!Number.isFinite(props.threshold) || props.threshold <= 0)
                throw new RangeError('Swipe threshold must be positive.')
              reset()
              rest(false)
              if (props.disabled || graphReady.value) return
              drag = owner.drag({
                axis: 'x',
                predict,
                bounds: { left: -360, right: 360 },
                onMove: (event) => {
                  diagnostics?.move()
                  lean(event.x)
                },
                onRelease: (event) => release(event.x, event.velocityX),
              })
            },
            { immediate: true },
          )
          return () => {
            revision++
            busy.value = false
            playback?.stop()
            stop()
            cancelLoad?.()
            if (executor?.prepare) graphReady.value = false
            stopGraph()
            drag?.dispose()
            drag = undefined
          }
        }),
      )
      if (executor)
        watch(
          [
            mounted,
            graphReady,
            () => props.disabled,
            () => props.threshold,
            () => props.animated,
            index,
            () => props.items.length,
          ],
          () => {
            stopGraph()
            if (!graphReady.value || props.disabled || !surface.available || index.value < 0) return
            const depth = Math.min(2, props.items.length - index.value - 1)
            const slots: Record<string, MotionSurface> = { card: surface }
            if (props.animated) {
              Object.assign(slots, stamps)
              for (let i = 1; i <= depth; i++) slots['layer' + i] = layers[i - 1]!
            }
            if (!Object.values(slots).every((slot) => slot.available)) return
            const control = executor.attach(
              deckDocument(props.threshold, props.animated, depth),
              slots,
              () => {
                if (graph === control) release(control.value('x'), control.velocity('x'))
              },
            )
            graph = control
            diagnostics?.attach(control)
          },
          { flush: 'post' },
        )
      watch(
        () => [props.modelValue, props.items] as const,
        (next, previous) => {
          const before = previous ? next[1].findIndex((card) => card.id === previous[0]) : -1
          reset()
          if (!graph) rest(false)
          // A restored back layer mounts in this flush. Let the complete graph own the
          // entrance, otherwise its initial zero would overwrite the undo animation.
          const token = revision
          void nextTick(() => {
            if (token === revision) enter(before, index.value)
          })
        },
        { flush: 'post' },
      )
      onScopeDispose(() => {
        revision++
        playback?.stop()
      })
      const stamp = (decision: SwipeDecision) => {
        const color = decision === 'accept' ? theme.value.colors.success : theme.value.colors.danger
        const leading = decision === 'accept'
        return h(
          ui.Box,
          {
            key: `stamp-${decision}`,
            motionSurface: stamps[decision],
            padding: 'sm',
            radius: 'md',
            accessibilityHidden: true,
            ...(platform === 'web'
              ? {
                  'aria-hidden': 'true',
                  class: 'm-swipe-deck-stamp',
                  style: {
                    gridArea: '1 / 1',
                    alignSelf: 'start',
                    justifySelf: leading ? 'start' : 'end',
                    margin: '24px',
                    border: `3px solid ${color}`,
                    pointerEvents: 'none',
                    zIndex: 2,
                  },
                }
              : {
                  horizontalAlignment: leading ? 'left' : 'right',
                  verticalAlignment: 'top',
                  margin: 24,
                  borderWidth: 3,
                  borderColor: color,
                  isUserInteractionEnabled: false,
                }),
          },
          () =>
            h(ui.Text, {
              text: (decision === 'accept' ? props.acceptLabel : props.rejectLabel).toUpperCase(),
              variant: 'heading',
              weight: '800',
              tone: leading ? 'success' : 'danger',
            }),
        )
      }
      return () => {
        if (!Number.isFinite(props.height) || props.height < 180)
          throw new RangeError('Swipe deck height must be at least 180.')
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'md',
            ...(platform === 'web'
              ? { role: 'region', 'aria-label': props.label, class: 'm-swipe-deck' }
              : { accessibilityLabel: props.label }),
          }),
          {
            default: () => [
              h(ui.Text, { text: props.label, variant: 'heading' }),
              h(
                ui.Box,
                {
                  height: props.height + 20,
                  motionRegion,
                  ...(platform === 'web'
                    ? { style: { display: 'grid', overflow: 'hidden', touchAction: 'pan-y' } }
                    : { clipToBounds: true }),
                },
                {
                  default: () =>
                    item.value
                      ? [
                          ...[2, 1]
                            .filter((depth) => props.items[index.value + depth])
                            .map((depth) =>
                              h(ui.Box, {
                                key: depth,
                                motionSurface: layers[depth - 1],
                                backgroundColor:
                                  depth === 1
                                    ? theme.value.colors.primarySoft
                                    : theme.value.colors.elevated,
                                radius: 'lg',
                                margin: depth * 8,
                                height: props.height,
                                accessibilityHidden: true,
                                ...(platform === 'web'
                                  ? { 'aria-hidden': 'true', style: { gridArea: '1 / 1' } }
                                  : {}),
                              }),
                            ),
                          h(
                            executor?.Card ?? ui.Card,
                            {
                              key: 'active',
                              id: props.id ? `${props.id}-card` : undefined,
                              motionSurface: surface,
                              padding: 'lg',
                              height: props.height,
                              radius: 'lg',
                              ...(platform === 'web'
                                ? {
                                    style: {
                                      gridArea: '1 / 1',
                                      userSelect: 'none',
                                      touchAction: 'pan-y',
                                    },
                                  }
                                : {}),
                            },
                            {
                              default: () =>
                                slots.item?.({ item: item.value, index: index.value }) ??
                                h(
                                  ui.Column,
                                  { gap: 'md' },
                                  {
                                    default: () => [
                                      item.value!.image
                                        ? h(ui.Image, {
                                            src: item.value!.image,
                                            alt: '',
                                            height: Math.max(80, props.height - 180),
                                            width: '100%',
                                            fit: 'cover',
                                            radius: 'md',
                                          })
                                        : null,
                                      h(ui.Text, { text: item.value!.title, variant: 'title' }),
                                      h(ui.Text, { text: item.value!.description, tone: 'muted' }),
                                    ],
                                  },
                                ),
                            },
                          ),
                          ...(props.animated ? (['accept', 'reject'] as const).map(stamp) : []),
                        ]
                      : [h(ui.Text, { text: props.emptyLabel, variant: 'heading' })],
                },
              ),
              h(
                ui.Row,
                { gap: 'sm', wrap: true },
                {
                  default: () => [
                    h(ui.Button, {
                      text: props.rejectLabel,
                      icon: 'x',
                      variant: 'secondary',
                      disabled: props.disabled || busy.value || !item.value,
                      onClick: () => void decide('reject'),
                    }),
                    h(ui.Button, {
                      text: props.acceptLabel,
                      icon: 'check',
                      disabled: props.disabled || busy.value || !item.value,
                      onClick: () => void decide('accept'),
                    }),
                    h(ui.Button, {
                      text: props.undoLabel,
                      icon: 'undo-2',
                      variant: 'ghost',
                      disabled: props.disabled || busy.value || !props.canUndo,
                      onClick: () => {
                        if (!props.disabled && !busy.value && props.canUndo) emit('undo')
                      },
                    }),
                  ],
                },
              ),
              h(ui.Text, {
                text: item.value
                  ? `${index.value + 1} / ${props.items.length} · ${item.value.title}`
                  : props.emptyLabel,
                variant: 'caption',
                ...(platform === 'web'
                  ? { role: 'status', 'aria-live': 'polite' }
                  : { accessibilityLiveRegion: 'polite' }),
              }),
            ],
          },
        )
      }
    },
  })
}
