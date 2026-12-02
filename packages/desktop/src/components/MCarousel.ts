import { computed, defineComponent, h, watch, type SlotsType, type VNode } from 'vue'
import {
  choiceKey,
  collectionKeys,
  componentMotion,
  resolveRadius,
  resolveSpace,
  type ChoiceValue,
} from '@getcortexlabs/mavis-core'
import { carouselProps, slideEntrance, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent, KeyEvent, NativeNode } from '../node.js'
import { familyOf, typography } from '../style.js'
import { MButton } from './actions.js'
import { MText } from './text.js'
import { clipBox, identityAttrs } from './media-support.js'

/** How far a slide is dragged before it gives way to the next one, as on the other renderers. */
const threshold = 40

/**
 * One slide at a time, with the slide after it a drag, a button or an arrow key away. The page
 * indicators are controls: Tab reaches them, and the arrow keys move between pages.
 */
export const MCarousel = defineComponent({
  name: 'MCarousel',
  inheritAttrs: false,
  props: carouselProps,
  emits: { 'update:modelValue': (_value: ChoiceValue) => true },
  slots: Object as SlotsType<{
    default?: (scope: { item: unknown; index: number; itemKey: ChoiceValue }) => VNode[]
    empty?: () => VNode[]
  }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const slide = useNode()
    const dots = new Map<string, NativeNode>()
    const keys = computed(() => collectionKeys(props.items, props.itemKey))
    const index = computed(() =>
      Math.max(
        0,
        keys.value.findIndex((key) => key === props.modelValue),
      ),
    )
    let direction = 1
    let dragged = false
    let refocus = false

    function choose(next: number) {
      if (props.disabled || next === index.value || !keys.value.length) return false
      direction = next > index.value ? 1 : -1
      emit('update:modelValue', keys.value[next]!)
      return true
    }
    function move(amount: number) {
      const count = keys.value.length
      if (!count) return false
      return choose(
        props.loop
          ? (index.value + amount + count) % count
          : Math.max(0, Math.min(count - 1, index.value + amount)),
      )
    }
    function settleSlide() {
      const node = slide.value
      if (!node) return
      host.motion(node).animate('x', 0, {
        duration: componentMotion(theme.value, 'layout').duration,
        ease: theme.value.motion.ease,
        reducedMotion: host.reducedMotion(),
      })
    }
    function drag(event: DragEvent) {
      const node = slide.value
      const count = keys.value.length
      if (!node || props.disabled || count < 2) return
      if (event.phase === 'start') dragged = true
      if (!dragged) return
      if (event.phase === 'cancel') {
        dragged = false
        settleSlide()
        return
      }
      const forward = event.dx < 0
      // The edge without a destination resists instead of travelling freely.
      const blocked = !props.loop && (forward ? index.value === count - 1 : index.value === 0)
      const offset = blocked ? event.dx * 0.3 : event.dx
      if (event.phase !== 'end') {
        host.motion(node).animate('x', offset, { reducedMotion: true })
        return
      }
      dragged = false
      if (!blocked && Math.abs(event.dx) >= threshold && Math.abs(event.dx) > Math.abs(event.dy))
        move(forward ? 1 : -1)
      else settleSlide()
    }
    function key(event: KeyEvent) {
      if (event.alt || event.mod || event.shift) return false
      const count = keys.value.length
      const steps: Record<string, () => boolean> = {
        ArrowRight: () => move(1),
        ArrowLeft: () => move(-1),
        Home: () => choose(0),
        End: () => choose(count - 1),
      }
      const step = steps[event.key]
      if (!step) return false
      // The indicator of the page that was asked for keeps the keyboard.
      refocus = step()
      return true
    }
    watch(index, (next, previous) => {
      direction = next > previous ? 1 : -1
      const count = keys.value.length
      if (count) host.backend.announce(`${props.slideLabel} ${next + 1} / ${count}`)
    })
    // The slide that arrives comes in from the side it was asked from.
    watch(
      () => (keys.value.length ? choiceKey(keys.value[index.value]!) : undefined),
      (current, previous) => {
        if (refocus) {
          refocus = false
          const dot = current === undefined ? undefined : dots.get(current)
          if (dot) host.backend.focus(dot)
        }
        const node = slide.value
        if (!node || previous === undefined || current === previous || host.reducedMotion()) return
        const { keyframes, transition } = slideEntrance(theme.value, direction)
        const motion = host.motion(node)
        motion.animate('x', keyframes.x![0]!, { reducedMotion: true })
        motion.animate('opacity', keyframes.opacity![0]!, { reducedMotion: true })
        motion.animate('x', 0, { duration: transition.duration, ease: theme.value.motion.ease })
        motion.animate('opacity', 1, {
          duration: transition.duration,
          ease: theme.value.motion.ease,
        })
      },
      { flush: 'post' },
    )

    return () => {
      const { colors } = theme.value
      const { target } = host.backend
      const own = identityAttrs('MCarousel', attrs, props.id)
      const count = keys.value.length
      const current = index.value
      const radius = resolveRadius(theme.value, 'lg')
      const viewport = count
        ? clipBox(host, { direction: 'column', align: 'stretch', radius }, [
            h(
              'view',
              {
                direction: 'column',
                align: 'stretch',
                cursor: props.disabled || count < 2 ? undefined : 'grab',
                onDrag: drag,
              },
              [
                h(
                  'view',
                  {
                    key: choiceKey(keys.value[current]!),
                    ref: slide,
                    direction: 'column',
                    align: 'stretch',
                    role: 'group',
                    label: `${props.slideLabel} ${current + 1} / ${count}`,
                  },
                  slots.default?.({
                    item: props.items[current],
                    index: current,
                    itemKey: keys.value[current]!,
                  }),
                ),
              ],
            ),
          ])
        : (slots.empty?.() ?? h(MText, { text: props.emptyLabel, tone: 'muted' }))
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'md'),
          ...own,
          role: own.role ?? 'group',
          label: own.label ?? props.label,
        },
        [
          h(
            'view',
            {
              direction: 'row',
              justify: 'between',
              align: 'center',
              gap: resolveSpace(theme.value, 'md'),
              wrap: true,
            },
            [
              h(MText, { text: props.label, variant: 'heading', as: 'h2' }),
              h('text', {
                text: count ? `${current + 1} / ${count}` : '0 / 0',
                ...typography(theme.value, target, 'caption'),
                color: colors.muted,
                role: 'status',
              }),
            ],
          ),
          viewport,
          h('view', { direction: 'row', justify: 'between', align: 'center', gap: 8 }, [
            h(MButton, {
              icon: 'arrow-left',
              variant: 'secondary',
              accessibilityLabel: props.previousLabel,
              shrink: 0,
              disabled: props.disabled || count < 2 || (!props.loop && current === 0),
              onClick: () => move(-1),
            }),
            h(
              'view',
              {
                direction: 'row',
                justify: 'center',
                align: 'center',
                gap: 4,
                wrap: true,
                width: 0,
                grow: 1,
              },
              keys.value.map((item, position) => {
                const name = choiceKey(item)
                const selected = position === current
                return h(
                  'press',
                  {
                    key: name,
                    ref: (node: unknown) => {
                      if (node) dots.set(name, node as NativeNode)
                      else dots.delete(name)
                    },
                    direction: 'row',
                    justify: 'center',
                    align: 'center',
                    minWidth: 32,
                    height: 32,
                    paddingX: 8,
                    radius: 16,
                    backgroundColor: selected ? colors.primary : undefined,
                    opacity: props.disabled ? 0.45 : 1,
                    focusColor: colors.primary,
                    cursor: props.disabled ? undefined : 'pointer',
                    disabled: props.disabled || undefined,
                    role: 'button',
                    state: selected ? 'current' : undefined,
                    label: `${props.slideLabel} ${position + 1}`,
                    onPress: () => choose(position),
                    onKey: key,
                  },
                  [
                    h('text', {
                      text: String(position + 1),
                      fontSize: theme.value.typography.caption.fontSize,
                      fontWeight: selected ? '700' : '500',
                      fontFamily: familyOf(theme.value, target),
                      color: selected ? colors.onPrimary : colors.text,
                      maxLines: 1,
                      accessibilityHidden: true,
                    }),
                  ],
                )
              }),
            ),
            h(MButton, {
              icon: 'arrow-right',
              variant: 'secondary',
              accessibilityLabel: props.nextLabel,
              shrink: 0,
              disabled: props.disabled || count < 2 || (!props.loop && current === count - 1),
              onClick: () => move(1),
            }),
          ]),
        ],
      )
    }
  },
})
