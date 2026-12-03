import {
  Teleport,
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type PropType,
} from 'vue'
import {
  dashboardNumber,
  effectColors,
  resolveRadius,
  resolveSpace,
  validateCards,
} from '@getcortexlabs/mavis-core'
import {
  confettiProps,
  gradientBackgroundProps,
  marqueeProps,
  particleFieldProps,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DesktopPlayback, Gradient } from '../node.js'
import { MCard, MButton } from './actions.js'
import { MColumn, MRow } from './layout.js'
import { MText } from './text.js'
import { ownAttrs, poseDelay, useReducedMotion, useWindowVisible } from './motion-support.js'

/** Items scroll past in a loop that stops on hover, on request and under reduced motion. */
export const MMarquee = defineComponent({
  name: 'MMarquee',
  inheritAttrs: false,
  props: marqueeProps,
  emits: { 'update:paused': (_paused: boolean) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const reduced = useReducedMotion(host)
    const visible = useWindowVisible(host)
    const viewport = useNode()
    const track = useNode()
    const requested = ref(props.autoplay)
    const failed = ref(false)
    const hovered = ref(false)
    const width = ref(0)
    watch(
      () => props.autoplay,
      (value) => {
        requested.value = value
      },
    )
    const distance = computed(() => props.items.length * (props.itemWidth + props.gap))
    const moving = computed(
      () => requested.value && !reduced.value && !failed.value && props.items.length > 0,
    )
    const running = computed(() => moving.value && !props.paused && !hovered.value && visible.value)
    const copies = computed(() =>
      moving.value ? Math.max(2, Math.ceil(width.value / Math.max(1, distance.value)) + 1) : 1,
    )
    let playback: DesktopPlayback | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let progress = 0
    let started = 0
    let generation = 0
    const cycle = () => (distance.value / props.speed) * 1000
    /** Stops where the strip is, keeping how far through the loop it was. */
    function halt() {
      generation++
      clearTimeout(timer)
      if (!playback) return
      progress = Math.min(1, progress + (Date.now() - started) / cycle())
      playback.cancel()
      playback = undefined
    }
    function run() {
      const node = track.value
      if (!node || !running.value || playback) return
      const token = ++generation
      const motion = host.motion(node)
      const [from, to] = props.direction === 'left' ? [0, -distance.value] : [-distance.value, 0]
      const go = () => {
        if (token !== generation) return
        started = Date.now()
        const current = motion.animate('x', to, {
          duration: cycle() * (1 - progress),
          ease: 'linear',
        })
        playback = current
        void current.finished.then((done) => {
          if (token !== generation || !done) return
          playback = undefined
          // A driver that finishes at once would spin this loop; the strip stays still instead.
          if (Date.now() - started < 16) {
            failed.value = true
            return
          }
          progress = 0
          run()
        })
      }
      // A strip held near the end of its loop starts the next one instead.
      if (progress > 0 && progress < 0.98) return go()
      progress = 0
      motion.animate('x', from, { reducedMotion: true })
      timer = setTimeout(go, poseDelay)
    }
    function restart() {
      halt()
      progress = 0
      if (track.value) host.motion(track.value).animate('x', 0, { reducedMotion: true })
      run()
    }
    watch([distance, () => props.speed, () => props.direction, moving, copies], restart, {
      flush: 'post',
    })
    watch(running, (value) => (value ? run() : halt()), { flush: 'post' })
    let stopLayout: (() => void) | undefined
    onMounted(() => {
      stopLayout = host.onLayout(() => {
        const next = viewport.value?.frame?.width ?? 0
        if (next !== width.value) width.value = next
      })
      run()
    })
    onBeforeUnmount(() => {
      stopLayout?.()
      halt()
    })
    function toggle() {
      const next = !requested.value || props.paused
      requested.value = next
      failed.value = false
      emit('update:paused', !next)
    }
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
      const own = ownAttrs('MMarquee', props.id, attrs)
      const part = (name: string) => (props.id ? `${props.id}-${name}` : undefined)
      const playing = requested.value && !props.paused
      const span = moving.value ? distance.value * copies.value : undefined
      return h(
        'view',
        {
          direction: 'column',
          gap: resolveSpace(theme.value, 'sm'),
          role: 'group',
          ...own,
          label: own.label ?? props.label,
        },
        [
          h(MRow, { gap: 'sm', justify: 'between', align: 'center', wrap: true }, () => [
            h(MText, { text: props.label, variant: 'heading' }),
            h(MButton, {
              id: part('toggle'),
              text: playing ? props.pauseLabel : props.playLabel,
              icon: playing ? 'pause' : 'play',
              variant: 'ghost',
              size: 'sm',
              disabled: reduced.value || !props.items.length,
              onClick: toggle,
            }),
          ]),
          h(
            'view',
            {
              ref: viewport,
              identifier: part('viewport'),
              layout: 'layers',
              clip: true,
              onHover: (inside: boolean) => {
                hovered.value = inside
              },
            },
            [
              h(
                'view',
                {
                  ref: track,
                  identifier: part('track'),
                  direction: 'row',
                  gap: props.gap,
                  align: 'stretch',
                  wrap: !moving.value || undefined,
                  width: span,
                  justifySelf: span === undefined ? undefined : 'start',
                },
                Array.from({ length: copies.value }, (_, copy) =>
                  props.items.map((item) =>
                    h(
                      MCard,
                      {
                        key: `${copy}:${typeof item.id}:${item.id}`,
                        width: props.itemWidth,
                        padding: 'md',
                        shrink: 0,
                        accessibilityHidden: copy > 0,
                      },
                      () =>
                        h(MColumn, { gap: 'sm' }, () => [
                          item.image
                            ? h('image', {
                                source: item.image,
                                fit: 'contain',
                                height: 64,
                                accessibilityHidden: true,
                              })
                            : null,
                          h(MText, { text: item.label, variant: 'heading' }),
                        ]),
                    ),
                  ),
                ).flat(),
              ),
            ],
          ),
        ],
      )
    }
  },
})

interface Piece {
  key: number
  x: number
  y: number
  width: number
  height: number
  color: string
  dx: number
  rise: number
  fall: number
  spin: number
  duration: number
}

const ConfettiPiece = defineComponent({
  name: 'MConfettiPiece',
  props: { piece: { type: Object as PropType<Piece>, required: true } },
  setup(props) {
    const host = useDesktopHost()
    const node = useNode()
    onMounted(() => {
      const target = node.value
      if (!target) return
      const { dx, rise, fall, spin, duration } = props.piece
      const motion = host.motion(target)
      const up = duration * 0.3
      motion.animate('x', dx, { duration, ease: 'easeOut' })
      motion.animate('rotate', spin, { duration, ease: 'linear' })
      void motion.animate('y', -rise, { duration: up, ease: 'easeOut' }).finished.then((done) => {
        if (!done || !host.nodes.has(target)) return
        motion.animate('y', fall, { duration: duration - up, ease: 'easeIn' })
        motion.animate('opacity', 0, { duration: duration - up, ease: 'easeIn' })
      })
    })
    return () => {
      const piece = props.piece
      return h('view', {
        ref: node,
        width: piece.width,
        height: piece.height,
        radius: 1,
        backgroundColor: piece.color,
        justifySelf: 'start',
        alignSelf: 'start',
        offsetX: piece.x,
        offsetY: piece.y,
        passthrough: true,
        accessibilityHidden: true,
      })
    }
  },
})

/** A burst of confetti above the window when the trigger changes; it clears itself. */
export const MConfetti = defineComponent({
  name: 'MConfetti',
  inheritAttrs: false,
  props: confettiProps,
  emits: {
    burst: () => true,
    skipped: (_reason: 'disabled' | 'reduced-motion' | 'unavailable') => true,
  },
  setup(props, { attrs, slots, emit, expose }) {
    const host = useDesktopHost()
    const reduced = useReducedMotion(host)
    const node = useNode()
    const pieces = shallowRef<Piece[]>([])
    let timer: ReturnType<typeof setTimeout> | undefined
    let serial = 0
    function stop() {
      clearTimeout(timer)
      timer = undefined
      if (pieces.value.length) pieces.value = []
    }
    function burst() {
      stop()
      const reason = props.disabled
        ? 'disabled'
        : host.reducedMotion()
          ? 'reduced-motion'
          : host.closed || !node.value
            ? 'unavailable'
            : null
      if (reason) {
        emit('skipped', reason)
        return
      }
      const count = dashboardNumber(props.count, 1, 180, 'count')
      const colors = effectColors(props.colors)
      const origin = host.frameInWindow(node.value!)
      const window = host.backend.viewport()
      const top = origin.y + origin.height * 0.25
      const made: Piece[] = Array.from({ length: count }, (_, index) => {
        const square = index % 3 === 0
        return {
          key: ++serial,
          x: origin.x + origin.width / 2 + (Math.random() - 0.5) * origin.width * 0.5,
          y: top,
          width: square ? 6 : 9,
          height: square ? 6 : 4,
          color: colors[index % colors.length]!,
          dx: Math.round((Math.random() - 0.5) * Math.min(window.width, 640) * 0.6),
          rise: Math.round(50 + Math.random() * 110),
          fall: Math.round(window.height - top + 40),
          spin: Math.round((Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 480)),
          duration: Math.round(1300 + Math.random() * 700),
        }
      })
      pieces.value = made
      timer = setTimeout(stop, Math.max(...made.map((piece) => piece.duration)) + 60)
      emit('burst')
    }
    expose({ burst, stop })
    // The initial token does not celebrate; only a later request does.
    watch(() => props.trigger, burst)
    watch([() => props.disabled, reduced], () => {
      if (props.disabled || reduced.value) stop()
    })
    onBeforeUnmount(() => clearTimeout(timer))
    return () => {
      dashboardNumber(props.count, 1, 180, 'count')
      effectColors(props.colors)
      return h(
        'view',
        { ref: node, direction: 'column', ...ownAttrs('MConfetti', props.id, attrs) },
        [
          slots.default?.(),
          pieces.value.length
            ? h(
                Teleport,
                { to: host.overlay },
                pieces.value.map((piece) => h(ConfettiPiece, { key: piece.key, piece })),
              )
            : null,
        ],
      )
    }
  },
})

interface Particle {
  key: number
  x: number
  dx: number
  dy: number
  color: string
  size: number
  shape: 'circle' | 'rectangle' | 'ring'
  lifetime: number
  until: number
}

const Spark = defineComponent({
  name: 'MParticle',
  props: { particle: { type: Object as PropType<Particle>, required: true } },
  setup(props) {
    const host = useDesktopHost()
    const node = useNode()
    onMounted(() => {
      const target = node.value
      if (!target) return
      const { dx, dy, lifetime } = props.particle
      const motion = host.motion(target)
      motion.animate('x', dx, { duration: lifetime, ease: 'linear' })
      motion.animate('y', dy, { duration: lifetime, ease: 'linear' })
      motion.animate('opacity', 0, { duration: lifetime, ease: 'easeIn' })
    })
    return () => {
      const { size, color, shape, x } = props.particle
      return h('view', {
        ref: node,
        width: size,
        height: shape === 'rectangle' ? Math.max(1, Math.round(size * 0.6)) : size,
        radius: shape === 'rectangle' ? 1 : size / 2,
        ...(shape === 'ring'
          ? { borderWidth: Math.max(1, size / 4), borderColor: color }
          : { backgroundColor: color }),
        justifySelf: 'start',
        alignSelf: 'end',
        offsetX: x,
        passthrough: true,
        accessibilityHidden: true,
      })
    }
  },
})

const Sparks = defineComponent({
  name: 'MParticles',
  props: { source: { type: Function as PropType<() => readonly Particle[]>, required: true } },
  setup: (props) => () =>
    props.source().map((particle) => h(Spark, { key: particle.key, particle })),
})

/** How often the field adds particles and lets go of the ones that faded. */
const emission = 250

/** Particles rise from the bottom of a box while it is active, behind its content. */
export const MParticleField = defineComponent({
  name: 'MParticleField',
  inheritAttrs: false,
  props: particleFieldProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const reduced = useReducedMotion(host)
    const visible = useWindowVisible(host)
    const field = useNode()
    const particles = shallowRef<Particle[]>([])
    const source = () => particles.value
    let ticker: ReturnType<typeof setInterval> | undefined
    let ending: ReturnType<typeof setTimeout> | undefined
    let emitting = false
    // A burst cut short by hiding the window is not played again when it shows.
    let spent = false
    let carry = 0
    let serial = 0
    function clear() {
      clearInterval(ticker)
      clearTimeout(ending)
      ticker = ending = undefined
      emitting = false
      carry = 0
      if (particles.value.length) particles.value = []
    }
    function spawn(now: number, width: number): Particle {
      const angle = ((Math.random() - 0.5) * 80 * Math.PI) / 180
      const travel = (props.speed * props.lifetime) / 1000
      return {
        key: ++serial,
        x: Math.round(Math.random() * Math.max(0, width - props.size)),
        dx: Math.round(travel * Math.sin(angle)),
        dy: -Math.round(travel * Math.cos(angle)),
        color: props.colors[serial % props.colors.length]!,
        size: props.size,
        shape: props.shape,
        lifetime: props.lifetime,
        until: now + props.lifetime,
      }
    }
    function step() {
      if (host.closed) return clear()
      const now = Date.now()
      const alive = particles.value.filter((particle) => particle.until > now)
      const born: Particle[] = []
      const width = field.value?.frame?.width ?? 0
      if (emitting && width > 0) {
        carry = Math.min(props.density, carry + (props.density * emission) / 1000)
        for (; carry >= 1; carry--) born.push(spawn(now, width))
      }
      if (!emitting && !alive.length) {
        clearInterval(ticker)
        ticker = undefined
      }
      if (born.length || alive.length !== particles.value.length)
        particles.value = [...alive, ...born]
    }
    function start() {
      clear()
      if (!props.active || reduced.value || host.closed || !visible.value || spent) return
      emitting = true
      ticker = setInterval(step, emission)
      if (props.duration !== undefined)
        ending = setTimeout(() => {
          emitting = false
          spent = true
        }, props.duration)
    }
    onMounted(start)
    watch(visible, (shown) => {
      if (shown) return start()
      if (emitting && props.duration !== undefined) spent = true
      clear()
    })
    watch(
      [
        () => props.active,
        reduced,
        () => props.density,
        () => props.speed,
        () => props.lifetime,
        () => props.duration,
        () => props.size,
        () => props.shape,
        () => props.colors,
      ],
      () => {
        spent = false
        start()
      },
      { deep: true },
    )
    onBeforeUnmount(clear)
    return () => {
      dashboardNumber(props.height, 40, 1600, 'height')
      dashboardNumber(props.density, 1, 60, 'density')
      dashboardNumber(props.speed, 0, 300, 'speed')
      dashboardNumber(props.lifetime, 100, 5000, 'lifetime')
      dashboardNumber(props.size, 1, 24, 'size')
      effectColors(props.colors)
      if (props.duration !== undefined) dashboardNumber(props.duration, 100, 60000, 'duration')
      return h(
        'view',
        {
          ref: field,
          layout: 'layers',
          clip: true,
          width: '100%',
          height: props.height,
          radius: resolveRadius(theme.value, props.radius),
          backgroundColor: props.backgroundColor,
          ...ownAttrs('MParticleField', props.id, attrs),
        },
        [h(Sparks, { source }), slots.default?.()],
      )
    }
  },
})

/** How often a moving gradient turns: ten steps a second keeps the redraws modest. */
const turn = 100

/** A gradient box whose angle turns slowly while it is active. */
export const MGradientBackground = defineComponent({
  name: 'MGradientBackground',
  inheritAttrs: false,
  props: gradientBackgroundProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const reduced = useReducedMotion(host)
    const visible = useWindowVisible(host)
    const node = useNode()
    // The turning angle goes straight to the host node, so the content is not rendered again.
    let shift = 0
    let timer: ReturnType<typeof setInterval> | undefined
    const running = computed(
      () => props.active && props.animated && !reduced.value && visible.value,
    )
    const paint = (): Gradient => ({
      colors: [...effectColors(props.colors)],
      angle: dashboardNumber(props.angle, -36000, 36000, 'angle') + shift,
    })
    function stop() {
      clearInterval(timer)
      timer = undefined
    }
    function update() {
      stop()
      const target = node.value
      // Hidden, it keeps its angle and turns on from there once the window shows.
      if (!visible.value) return
      if (shift && target && !running.value) {
        shift = 0
        const previous = target.props.gradient
        target.props.gradient = paint()
        host.update(target, 'gradient', previous)
      }
      if (!running.value || !target) return
      timer = setInterval(() => {
        if (host.closed || !host.nodes.has(target)) return stop()
        shift = (shift + (180 * turn) / props.duration) % 360
        const previous = target.props.gradient
        target.props.gradient = paint()
        host.update(target, 'gradient', previous)
      }, turn)
    }
    onMounted(update)
    watch([running, () => props.duration], update, { flush: 'post' })
    onBeforeUnmount(stop)
    return () => {
      dashboardNumber(props.height, 40, 1600, 'height')
      dashboardNumber(props.duration, 1000, 120000, 'duration')
      const gradient = paint()
      return h(
        'view',
        {
          ref: node,
          layout: 'layers',
          clip: true,
          width: '100%',
          height: props.height,
          radius: resolveRadius(theme.value, props.radius),
          backgroundColor: gradient.colors[0],
          gradient,
          ...ownAttrs('MGradientBackground', props.id, attrs),
        },
        slots.default?.(),
      )
    }
  },
})
