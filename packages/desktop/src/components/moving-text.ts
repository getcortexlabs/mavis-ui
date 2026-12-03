import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { resolveNumberFlowFormat, resolveSpace } from '@getcortexlabs/mavis-core'
import {
  animatedTextProps,
  numberFlowProps,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { NativeNode } from '../node.js'
import { typography } from '../style.js'
import { MIcon } from './text.js'
import { ownAttrs, poseDelay, useReducedMotion } from './motion-support.js'

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined
const graphemes = (text: string) =>
  segmenter ? [...segmenter.segment(text)].map((part) => part.segment) : Array.from(text)
/** Longer text is shown still, as Jolt does for its plain-text presentations. */
const budget = 256

const leaves = (node: NativeNode): NativeNode[] =>
  node.kind === 'text' ? [node] : node.children.flatMap(leaves)

/** Words or letters rise into place one after another through the host drivers. */
export const MAnimatedText = defineComponent({
  name: 'MAnimatedText',
  inheritAttrs: false,
  props: animatedTextProps,
  setup(props, { attrs, expose }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const shrink = useLayoutShrink()
    const reduced = useReducedMotion(host)
    const node = useNode()
    let timers: ReturnType<typeof setTimeout>[] = []
    let generation = 0
    const validate = () => {
      if (
        !Number.isFinite(props.duration) ||
        props.duration <= 0 ||
        !Number.isFinite(props.stagger) ||
        props.stagger < 0 ||
        !Number.isFinite(props.distance) ||
        !Number.isFinite(props.delay) ||
        props.delay < 0 ||
        !['word', 'letter'].includes(props.by) ||
        (props.gradient !== undefined &&
          (!Array.isArray(props.gradient.colors) || props.gradient.colors.length < 2))
      )
        throw new RangeError(
          'MAnimatedText requires a positive duration, nonnegative stagger and delay, finite distance and at least two gradient colors.',
        )
    }
    const words = computed(() => props.text.split(/\s+/).filter(Boolean))
    const split = computed(
      () =>
        props.animated &&
        !reduced.value &&
        words.value.length > 0 &&
        graphemes(props.text).length <= budget,
    )
    function clear() {
      generation++
      for (const timer of timers) clearTimeout(timer)
      timers = []
    }
    function play() {
      validate()
      clear()
      const target = node.value
      if (!target || !split.value) return
      const token = generation
      const pieces = leaves(target)
      for (const piece of pieces) {
        const motion = host.motion(piece)
        motion.animate('opacity', 0, { reducedMotion: true })
        motion.animate('y', props.distance, { reducedMotion: true })
      }
      const { ease } = theme.value.motion
      pieces.forEach((piece, index) => {
        const enter = () => {
          if (token !== generation || !host.nodes.has(piece)) return
          const entrance = host.motion(piece).animate(
            { opacity: 1, y: 0 },
            {
              type: 'tween',
              duration: props.duration,
              ease,
              reducedMotion: host.reducedMotion(),
            },
          )
          if (props.settle && index === pieces.length - 1)
            void entrance.finished.then((completed) => {
              if (!completed || token !== generation || !host.nodes.has(target)) return
              // Once the last word lands the line gives a soft lift, as on the other renderers.
              const { pressScale, releaseDuration } = theme.value.motion
              host
                .motion(target)
                .animate(
                  { scale: [1, 1 + (1 - pressScale) * 1.4, 1] },
                  { type: 'tween', duration: releaseDuration * 0.9, ease: 'easeOut' },
                )
            })
        }
        timers.push(setTimeout(enter, poseDelay + props.delay + index * props.stagger))
      })
    }
    onMounted(() => {
      if (props.appear) play()
    })
    watch(
      [() => props.text, () => props.replayKey, () => props.by, () => props.animated, split],
      play,
      { flush: 'post' },
    )
    onBeforeUnmount(clear)
    expose({ replay: play })
    return () => {
      validate()
      const type = typography(theme.value, host.backend.target, props.variant)
      const color = theme.value.colors[props.tone]
      const own = ownAttrs('MAnimatedText', props.id, attrs)
      if (!split.value)
        return h('text', {
          ref: node,
          text: props.text,
          ...type,
          color,
          shrink: shrink.value,
          ...own,
        })
      const piece = (text: string, key: string) =>
        h('text', { key, text, ...type, color, maxLines: 1, accessibilityHidden: true })
      // A label on the Mac measures two points of padding on either side of its glyphs.
      const inset = host.backend.target === 'macos' ? 4 : 0
      return h(
        'view',
        {
          ref: node,
          direction: 'row',
          wrap: true,
          gap: Math.max(0, Math.round(type.fontSize * 0.25) - inset),
          shrink: shrink.value,
          ...own,
          label: own.label ?? props.text,
        },
        words.value.map((word, index) =>
          props.by === 'letter'
            ? h(
                'view',
                { key: `${index}:${word}`, direction: 'row', gap: -inset },
                graphemes(word).map((letter, at) => piece(letter, String(at))),
              )
            : piece(word, `${index}:${word}`),
        ),
      )
    }
  },
})

const directions = ['auto', 'up', 'down']

/** A formatted number that rolls into its new value, and can show which way it went. */
export const MNumberFlow = defineComponent({
  name: 'MNumberFlow',
  inheritAttrs: false,
  props: numberFlowProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const shrink = useLayoutShrink()
    const node = useNode()
    const trend = ref<'up' | 'down'>()
    let timer: ReturnType<typeof setTimeout> | undefined
    const format = computed(
      () =>
        props.formatValue ??
        new Intl.NumberFormat(props.locale, resolveNumberFlowFormat(props.format)).format,
    )
    const text = computed(() => {
      if (!Number.isFinite(props.duration) || props.duration <= 0)
        throw new RangeError('MNumberFlow duration must be positive.')
      if (!Number.isFinite(props.value)) throw new RangeError('MNumberFlow value must be finite.')
      if (!directions.includes(props.direction))
        throw new RangeError('MNumberFlow direction must be auto, up or down.')
      if (
        props.bounce !== undefined &&
        (!Number.isFinite(props.bounce) || props.bounce < 0 || props.bounce > 1)
      )
        throw new RangeError('MNumberFlow bounce must be between 0 and 1.')
      return format.value(props.value)
    })
    const spoken = () => (props.label ? `${props.label}: ${text.value}` : text.value)
    function settle(target: NativeNode) {
      clearTimeout(timer)
      const motion = host.motion(target)
      motion.animate('opacity', 1, { reducedMotion: true })
      motion.animate('y', 0, { reducedMotion: true })
    }
    watch(
      () => props.value,
      (value, previous) => {
        if (value === previous) return
        trend.value = value > previous ? 'up' : 'down'
        if (props.announce) host.backend.announce(spoken())
        const target = node.value
        if (!target || !props.animated || host.reducedMotion()) return
        const up = props.direction === 'auto' ? value > previous : props.direction === 'up'
        const offset = Math.round(theme.value.typography[props.variant].fontSize * 0.6)
        clearTimeout(timer)
        const motion = host.motion(target)
        motion.animate('opacity', 0, { reducedMotion: true })
        motion.animate('y', up ? offset : -offset, { reducedMotion: true })
        timer = setTimeout(() => {
          if (!host.nodes.has(target)) return
          const reducedMotion = host.reducedMotion()
          const ease = theme.value.motion.ease
          const tween = { type: 'tween', duration: props.duration, ease, reducedMotion } as const
          motion.animate({ opacity: 1 }, tween)
          // A bounce lands the number on a spring, as the shared roll does.
          motion.animate(
            { y: 0 },
            props.bounce === undefined
              ? tween
              : { type: 'spring', duration: props.duration, bounce: props.bounce, reducedMotion },
          )
        }, poseDelay)
      },
      { flush: 'post' },
    )
    watch(
      () => props.animated,
      (animated) => {
        if (!animated && node.value) settle(node.value)
      },
    )
    onBeforeUnmount(() => clearTimeout(timer))
    return () => {
      const number = h('text', {
        ref: node,
        text: text.value,
        ...typography(theme.value, host.backend.target, props.variant),
        color: theme.value.colors[props.tone],
        maxLines: 1,
        shrink: props.trend ? 0 : shrink.value,
        ...ownAttrs('MNumberFlow', props.id, attrs),
        label: spoken(),
      })
      if (!props.trend) return number
      return h(
        'view',
        {
          direction: 'row',
          align: 'center',
          gap: resolveSpace(theme.value, 'xs'),
          shrink: shrink.value,
        },
        [
          number,
          trend.value
            ? h(MIcon, {
                key: trend.value,
                name: trend.value === 'up' ? 'trending-up' : 'trending-down',
                size: 20,
                tone: trend.value === 'up' ? 'success' : 'danger',
              })
            : null,
        ],
      )
    }
  },
})
