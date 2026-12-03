import { computed, defineComponent, h, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import {
  badgeColors,
  badgePulse,
  checkChipLabels,
  checkProgressLabels,
  chipColors,
  progressLoop,
  progressMotion,
  progressSizes,
  progressState,
  resolveIconSize,
  skeletonCycle,
  skeletonPulse,
  skeletonWave,
  resolveRadius,
} from '@getcortexlabs/mavis-core'
import type { MotionSurface } from '@getcortexlabs/mavis-core/experimental'
import {
  badgeProps,
  chipEmits,
  chipProps,
  createArrival,
  progressProps,
  skeletonProps,
  useButtonAction,
  useChipMark,
  useHandover,
  useLayoutShrink,
  useMavisTheme,
  useMomentPresence,
  useMotionLoop,
  useProgressFill,
  useReplacement,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { leadingEdge, useMotionSurface } from '../motion.js'
import { boxProps, familyOf, hostAttrs, typography } from '../style.js'
import { MButton } from './actions.js'
import { MColumn } from './layout.js'
import { MIcon } from './text.js'
import { useReducedMotion } from './status-motion.js'
import { useWindowVisible } from './motion-support.js'

/** One copy of a badge's count: its own node, so the outgoing and incoming counts move apart. */
const CountText = defineComponent({
  inheritAttrs: false,
  props: { surface: { type: Object as PropType<MotionSurface>, required: true } },
  setup(props, { attrs }) {
    const node = useNode()
    useMotionSurface(() => props.surface, node)
    return () => h('text', { ...attrs, ref: node })
  },
})

export const MBadge = defineComponent({
  name: 'MBadge',
  inheritAttrs: false,
  props: badgeProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const { target } = host.backend
    const shrink = useLayoutShrink()
    const reduced = useReducedMotion()
    const shown = useWindowVisible(host)
    const presence = useMomentPresence(() => props.visible, { appear: () => props.appear })
    const ring = useMotionLoop(
      () => props.pulse && props.visible && !reduced.value,
      badgePulse,
      () => !shown.value,
    )
    // A changed count rolls: the previous one leaves as the next one rises into its place.
    const counts = useReplacement(() => String(props.text), { motion: 'message' })
    const node = useNode()
    const halo = useNode()
    useMotionSurface(() => presence.surface, node)
    useMotionSurface(() => (props.pulse ? ring : undefined), halo)
    return () => {
      if (!presence.present.value) return null
      const colors = badgeColors(theme.value.colors, props.tone)
      const small = props.size === 'sm'
      const named = props.accessibilityLabel !== undefined
      return h(
        'view',
        {
          ref: node,
          layout: 'layers',
          alignSelf: 'start',
          shrink: shrink.value,
          ...hostAttrs('MBadge', props, attrs),
          role: named ? 'img' : undefined,
          accessibilityHidden: props.accessibilityHidden || !props.visible || undefined,
        },
        [
          props.pulse
            ? h('view', {
                ref: halo,
                radius: 999,
                borderWidth: 2,
                borderColor: colors.color,
                opacity: 0,
                passthrough: true,
                accessibilityHidden: true,
              })
            : null,
          h(
            'view',
            {
              direction: 'row',
              justify: 'center',
              align: 'center',
              minWidth: small ? 22 : 28,
              paddingX: small ? 8 : 10,
              paddingY: small ? 3 : 5,
              radius: 999,
              backgroundColor: colors.backgroundColor,
            },
            [
              h(
                'view',
                { layout: 'layers', shrink: 1 },
                counts.value.map((copy) =>
                  h(CountText, {
                    key: copy.key,
                    surface: copy.surface,
                    text: copy.value,
                    fontSize: small ? 11 : 13,
                    fontWeight: '600',
                    fontFamily: familyOf(theme.value, target),
                    lineHeight: 1.4,
                    color: colors.color,
                    textAlign: 'center',
                    shrink: 1,
                    absolute: copy.leaving || undefined,
                    accessibilityHidden: named || copy.leaving || undefined,
                  }),
                ),
              ),
            ],
          ),
        ],
      )
    }
  },
})

export const MChip = defineComponent({
  name: 'MChip',
  inheritAttrs: false,
  props: chipProps,
  emits: chipEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const { target } = useDesktopHost().backend
    const shrink = useLayoutShrink()
    const pressed = ref(false)
    const mark = useChipMark(
      () => props.selectable && props.modelValue,
      () => Boolean(props.icon),
    )
    const markNode = useNode()
    useMotionSurface(() => (props.selectable ? mark.surface : undefined), markNode)
    return () => {
      checkChipLabels(props.label, props.removable, props.removeLabel)
      const { colors: palette, control } = theme.value
      const selected = props.selectable && props.modelValue
      const colors = chipColors(palette, props.tone, selected)
      const icon = selected ? 'check' : props.icon
      const size = resolveIconSize('sm')
      const content = [
        icon || props.selectable
          ? h('view', { ref: markNode, layout: 'layers', width: size, height: size, shrink: 0 }, [
              icon || mark.leaving.value
                ? h(MIcon, {
                    name: icon ?? 'check',
                    size,
                    tone: selected || mark.leaving.value ? props.tone : 'muted',
                  })
                : null,
            ])
          : null,
        h('text', {
          text: props.label,
          ...typography(theme.value, target, 'caption', '600'),
          lineHeight: 1.4,
          color: colors.color,
          shrink: 1,
          accessibilityHidden: props.selectable || undefined,
        }),
      ]
      const face = {
        direction: 'row',
        justify: 'center',
        align: 'center',
        gap: 6,
        minHeight: control.sm.height,
        paddingX: 14,
        paddingY: 6,
        grow: 1,
        shrink: 1,
        radius: 999,
      }
      return h(
        'view',
        {
          ...boxProps(theme.value, props, shrink.value),
          direction: 'row',
          align: 'stretch',
          alignSelf: 'start',
          radius: 999,
          backgroundColor: colors.backgroundColor,
          borderWidth: 1,
          borderColor: colors.borderColor,
          opacity: props.disabled ? 0.45 : 1,
          ...hostAttrs(
            'MChip',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
        },
        [
          props.selectable
            ? h(
                'press',
                {
                  ...face,
                  opacity: pressed.value ? 0.82 : 1,
                  focusColor: palette[props.tone],
                  disabled: props.disabled || undefined,
                  role: 'button',
                  state: props.modelValue ? 'checked' : 'unchecked',
                  label: props.label,
                  onPress: () => {
                    if (!props.disabled) emit('update:modelValue', !props.modelValue)
                  },
                  onPressChange: (value: boolean) => {
                    pressed.value = value
                  },
                },
                content,
              )
            : h('view', face, content),
          props.removable
            ? h(MButton, {
                icon: 'x',
                size: 'sm',
                variant: 'ghost',
                disabled: props.disabled,
                accessibilityLabel: props.removeLabel,
                shrink: 0,
                onClick: () => {
                  if (!props.disabled) emit('remove')
                },
              })
            : null,
        ],
      )
    }
  },
})

export const MProgress = defineComponent({
  name: 'MProgress',
  inheritAttrs: false,
  props: progressProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const shrink = useLayoutShrink()
    const reduced = useReducedMotion()
    const shown = useWindowVisible(host)
    const reading = computed(() => progressState(props.value, props.max))
    const track = useNode()
    const fillNode = useNode()
    const segment = useNode()
    const width = ref(0)
    const stop = host.onLayout(() => {
      const next = track.value?.frame?.width ?? 0
      if (next !== width.value) width.value = next
    })
    onBeforeUnmount(stop)
    const fill = useProgressFill(() => reading.value.ratio)
    // The busy segment is the loop every renderer shares; reduced motion holds it in the middle.
    const travel = useMotionLoop(
      () => props.indeterminate && !reduced.value && width.value > 0,
      () => progressLoop(width.value),
      () => !shown.value,
    )
    useMotionSurface(() => (props.indeterminate ? undefined : fill), fillNode, leadingEdge)
    useMotionSurface(() => (props.indeterminate ? travel : undefined), segment, leadingEdge)
    return () => {
      checkProgressLabels(props.label, props.indeterminateLabel)
      const { colors } = theme.value
      const current = reading.value
      return h(
        'view',
        {
          ref: track,
          ...boxProps(theme.value, props, shrink.value),
          layout: 'layers',
          height: progressSizes[props.size],
          radius: 999,
          backgroundColor: colors.border,
          clip: true,
          ...hostAttrs(
            'MProgress',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
          label: `${props.label}, ${props.indeterminate ? props.indeterminateLabel : current.text}`,
        },
        [
          props.indeterminate
            ? h('view', {
                key: 'segment',
                ref: segment,
                width: `${progressMotion.segment * 100}%`,
                justifySelf: 'start',
                radius: 999,
                backgroundColor: colors[props.tone],
                accessibilityHidden: true,
              })
            : h('view', {
                key: 'fill',
                ref: fillNode,
                radius: 999,
                backgroundColor: colors[props.tone],
                accessibilityHidden: true,
              }),
        ],
      )
    }
  },
})

/** Takes the arrival of a skeleton's content. */
const ArrivalBox = defineComponent({
  inheritAttrs: false,
  props: {
    motionSurface: Object as PropType<MotionSurface>,
    grow: Number,
    shrink: Number,
  },
  setup(props, { slots }) {
    const node = useNode()
    useMotionSurface(() => props.motionSurface, node)
    return () =>
      h(
        'view',
        { ref: node, layout: 'layers', grow: props.grow ?? 0, shrink: props.shrink ?? 0 },
        slots.default?.(),
      )
  },
})
const Arrival = createArrival({ Box: ArrivalBox, Column: MColumn })

export const MSkeleton = defineComponent({
  name: 'MSkeleton',
  inheritAttrs: false,
  props: skeletonProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const shrink = useLayoutShrink()
    const reduced = useReducedMotion()
    const shown = useWindowVisible(host)
    const handed = ref(false)
    const placed = ref(false)
    host.afterLayout(() => {
      placed.value = true
    })
    // The placeholder stays over the arriving content, out of the layout, and fades as it lands.
    const fading = ref(false)
    const ghost = useNode()
    const handover = useHandover(() => {
      fading.value = false
    })
    useMotionSurface(() => (fading.value ? handover : undefined), ghost)
    watch(
      () => props.loading,
      (loading, before) => {
        if (before && !loading) {
          handed.value = true
          fading.value = Boolean(slots.default) && !reduced.value
        } else if (loading) {
          handed.value = false
          fading.value = false
        }
      },
    )
    const node = useNode()
    const band = useNode()
    // Windows does not clip a view to its corners yet, so a sweep would show past a round shape.
    const sweeps = () => props.effect === 'shimmer' && host.backend.target === 'macos'
    const running = () => props.animated && props.loading && !reduced.value && placed.value
    // The same pulse as the other renderers; every wave placeholder keeps one clock.
    const pulse = useMotionLoop(
      () => running() && !sweeps(),
      () =>
        skeletonPulse(
          props.effect === 'wave' && node.value ? skeletonWave(host.frameInWindow(node.value)) : 0,
        ),
      () => !shown.value,
    )
    const shimmer = useMotionLoop(
      () => running() && sweeps(),
      () => {
        const width = node.value?.frame?.width ?? 0
        return {
          frames: { x: [-width * 0.4, width], opacity: [1, 1] },
          options: { type: 'tween', duration: skeletonCycle, ease: 'easeInOut' },
          rest: { opacity: 0 },
        }
      },
      () => !shown.value,
    )
    useMotionSurface(() => (sweeps() ? undefined : pulse), node)
    useMotionSurface(() => (sweeps() ? shimmer : undefined), band)
    return () => {
      if (!props.loading)
        return slots.default
          ? h('view', { layout: 'layers', grow: props.grow ?? 0, shrink: props.shrink ?? 0 }, [
              h(Arrival, { animated: handed.value, index: props.index }, slots),
              fading.value
                ? h('view', {
                    ref: ghost,
                    absolute: true,
                    radius: resolveRadius(theme.value, props.radius),
                    backgroundColor: theme.value.colors.border,
                    passthrough: true,
                    accessibilityHidden: true,
                  })
                : null,
            ])
          : null
      const { colors } = theme.value
      const stretch = props.width === undefined || props.width === 'auto'
      return h(
        'view',
        {
          ref: node,
          ...boxProps(theme.value, props, shrink.value),
          layout: 'layers',
          alignSelf: stretch ? 'stretch' : 'start',
          backgroundColor: colors.border,
          clip: true,
          passthrough: true,
          ...hostAttrs('MSkeleton', { id: props.id }, attrs),
          accessibilityHidden: true,
        },
        [
          sweeps()
            ? h('view', {
                ref: band,
                width: '40%',
                justifySelf: 'start',
                opacity: 0,
                gradient: {
                  colors: [colors.border, colors.surface, colors.border],
                  angle: 90,
                },
              })
            : null,
        ],
      )
    }
  },
})
