import {
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  onScopeDispose,
  ref,
  watch,
  type Component,
} from '@vue/runtime-core'
import { createMotionSurface, type MotionControlledPlayback } from '../experimental.js'
import { validateCards } from '../creative-controls.js'
import { marqueeProps } from './creative-props.js'
import type { CreativeUI } from './creative-controls.js'
import { useComponentMoment } from './component-motion.js'

export const marqueeHostProps = { moving: Boolean, fade: Boolean }
export function createMarquee(
  ui: Pick<CreativeUI, 'Box' | 'Column' | 'Row' | 'Text' | 'Button' | 'Card' | 'Image'> & {
    MarqueeHost: Component
    Icon?: Component
  },
  platform: 'web' | 'native',
) {
  const Glyph = defineComponent({
    name: 'MMarqueeGlyph',
    props: { playing: Boolean },
    setup(props) {
      const moment = useComponentMoment(() => props.playing, 'pop')
      return () =>
        ui.Icon
          ? h(ui.Icon, {
              name: props.playing ? 'pause' : 'play',
              size: 16,
              tone: 'primary',
              motionSurface: moment.surface,
            })
          : null
    },
  })
  return defineComponent({
    name: 'MMarquee',
    inheritAttrs: false,
    props: marqueeProps,
    emits: { 'update:paused': (_paused: boolean) => true },
    setup(props, { attrs, emit }) {
      const surface = markRaw(createMotionSurface())
      const environment = ref({ reduced: true, paused: true, width: 0 })
      const requested = ref(props.autoplay),
        failed = ref(false),
        available = ref(false)
      const distance = computed(() => props.items.length * (props.itemWidth + props.gap))
      const moving = computed(
        () =>
          requested.value && !environment.value.reduced && !failed.value && props.items.length > 0,
      )
      const running = computed(() => moving.value && !props.paused && !environment.value.paused)
      let playback: MotionControlledPlayback | undefined
      function stop() {
        playback?.stop()
        playback = undefined
      }
      /** One endless playback: Jolt repeats the strip's travel until it is stopped. */
      function start() {
        if (!available.value || !moving.value) return
        const [from, to] = props.direction === 'left' ? [0, -distance.value] : [-distance.value, 0]
        const current = surface.animate(
          { x: [from, to] },
          {
            type: 'tween',
            duration: (distance.value / props.speed) * 1000,
            ease: 'linear',
            repeat: Infinity,
          },
        )
        playback = current
        if (!running.value) current.pause()
        // An endless loop completes only on a backend that cannot loop: the strip stays still.
        void current.finished.then((completed) => {
          if (completed && playback === current) failed.value = true
        })
      }
      function rebuild() {
        // Cloning or wrapping items changes the transform origin. Refresh Jolt's
        // geometry after Vue patches, before stopping or starting its playback.
        if (available.value) surface.refresh()
        stop()
        if (moving.value) start()
        else if (surface.available) surface.set({ x: 0 })
      }
      onScopeDispose(
        surface.use(() => {
          surface.set({ x: 0 })
          available.value = true
          rebuild()
          return () => {
            available.value = false
            stop()
          }
        }),
      )
      watch(
        () => props.autoplay,
        (value) => {
          requested.value = value
        },
      )
      watch(() => [distance.value, props.speed, props.direction, moving.value], rebuild, {
        flush: 'post',
      })
      // A wider viewport renders more copies; the loop keeps its place and rereads the geometry.
      watch(
        () => environment.value.width,
        () => {
          if (available.value) surface.refresh()
        },
        { flush: 'post' },
      )
      watch(running, (run) => {
        if (!available.value || !playback) return
        if (run) playback.resume()
        else playback.pause()
      })
      onScopeDispose(stop)
      return () => {
        validateCards(props.items.map((item) => ({ id: item.id, title: item.label })))
        if (
          !Number.isFinite(props.speed) ||
          props.speed <= 0 ||
          props.speed > 500 ||
          !Number.isFinite(props.itemWidth) ||
          props.itemWidth < 80 ||
          !Number.isFinite(props.gap) ||
          props.gap < 0
        )
          throw new RangeError(
            'Marquee requires speed in (0, 500], itemWidth >= 80 and a nonnegative gap.',
          )
        const copies = moving.value
          ? Math.max(2, Math.ceil(environment.value.width / Math.max(1, distance.value)) + 1)
          : 1
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'sm',
            ...(platform === 'web'
              ? { class: 'm-marquee', role: 'region', 'aria-label': props.label }
              : { accessibilityLabel: props.label }),
          }),
          {
            default: () => [
              h(
                ui.Row,
                { gap: 'sm', justify: 'between', wrap: true },
                {
                  default: () => [
                    h(ui.Text, { text: props.label, variant: 'heading' }),
                    h(
                      ui.Button,
                      {
                        text: requested.value && !props.paused ? props.pauseLabel : props.playLabel,
                        variant: 'ghost',
                        size: 'sm',
                        disabled: environment.value.reduced || !props.items.length,
                        onClick: () => {
                          const next = !requested.value || props.paused
                          requested.value = next
                          failed.value = false
                          emit('update:paused', !next)
                        },
                      },
                      ui.Icon
                        ? {
                            leading: () => h(Glyph, { playing: requested.value && !props.paused }),
                          }
                        : undefined,
                    ),
                  ],
                },
              ),
              h(
                ui.MarqueeHost,
                {
                  moving: moving.value,
                  fade: props.fade && moving.value,
                  onEnvironment: (value: typeof environment.value) => {
                    environment.value = value
                  },
                },
                {
                  default: () =>
                    h(
                      ui.Box,
                      {
                        id: props.id ? `${props.id}-track` : undefined,
                        motionSurface: surface,
                        ...(platform === 'web'
                          ? {
                              style: {
                                width: moving.value ? `${distance.value * copies}px` : '100%',
                              },
                            }
                          : {
                              width: moving.value ? distance.value * copies : '100%',
                              horizontalAlignment: 'left',
                            }),
                      },
                      {
                        default: () =>
                          h(
                            ui.Row,
                            {
                              gap: props.gap,
                              wrap: !moving.value,
                              ...(platform === 'web' ? { role: 'list' } : {}),
                            },
                            {
                              default: () =>
                                Array.from({ length: copies }, (_, copy) =>
                                  props.items.map((item) =>
                                    h(
                                      ui.Card,
                                      {
                                        key: `${copy}:${typeof item.id}:${item.id}`,
                                        width: props.itemWidth,
                                        padding: 'md',
                                        accessibilityHidden: copy > 0,
                                        ...(platform === 'web'
                                          ? {
                                              role: 'listitem',
                                              inert: copy > 0 || undefined,
                                              style: { flexShrink: 0 },
                                            }
                                          : {}),
                                      },
                                      {
                                        default: () =>
                                          h(
                                            ui.Column,
                                            { gap: 'sm' },
                                            {
                                              default: () => [
                                                item.image
                                                  ? h(ui.Image, {
                                                      src: item.image,
                                                      alt: '',
                                                      height: 64,
                                                      fit: 'contain',
                                                    })
                                                  : null,
                                                h(ui.Text, {
                                                  text: item.label,
                                                  variant: 'heading',
                                                }),
                                              ],
                                            },
                                          ),
                                      },
                                    ),
                                  ),
                                ),
                            },
                          ),
                      },
                    ),
                },
              ),
            ],
          },
        )
      }
    },
  })
}
