import { defineComponent, h, onBeforeUnmount, watch } from 'vue'
import { finiteRange, positiveSize, resolveRadius } from '@getcortexlabs/mavis-core'
import type { MotionPlayback } from '@getcortexlabs/mavis-core/experimental'
import {
  compareHintFrames,
  imageCompareProps,
  useMavisTheme,
  usePartition,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { surfaceAdapter } from '../motion.js'
import type { DragEvent, KeyEvent } from '../node.js'
import { familyOf } from '../style.js'
import { MIcon } from './text.js'
import { MImage } from './MImage.js'
import { clamp, clipBox, identityAttrs, useSize } from './media-support.js'

const knob = 42

/** Two pictures of the same place, with a divider that uncovers one over the other. */
export const MImageCompare = defineComponent({
  name: 'MImageCompare',
  inheritAttrs: false,
  props: imageCompareProps,
  emits: { 'update:modelValue': (_value: number) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const stage = useNode()
    const divider = useNode()
    const size = useSize(stage)
    const state = usePartition(
      () => finiteRange(props.modelValue, 0, 100),
      () => ({ min: 0, max: 100, step: props.step, disabled: props.disabled }),
      (value) => emit('update:modelValue', value),
    )
    const vertical = () => props.orientation === 'vertical'
    const extent = () => (vertical() ? size.value.height : size.value.width)
    const loaded = new Set<string>()
    let hinted = false
    let sway: MotionPlayback | undefined
    function rest() {
      if (!sway) return
      sway.stop()
      sway = undefined
      if (divider.value)
        host.motion(divider.value).animate(vertical() ? 'y' : 'x', 0, { reducedMotion: true })
    }
    function shown(side: string) {
      loaded.add(side)
      const target = divider.value
      if (!props.hint || hinted || loaded.size < 2 || props.disabled || state.dragging.value) return
      if (!target || host.reducedMotion()) return
      hinted = true
      const frames = compareHintFrames().map((percent) => (percent * extent()) / 100)
      sway = surfaceAdapter(host, target).animate(vertical() ? { y: frames } : { x: frames }, {
        type: 'tween',
        duration: 1400,
        ease: 'easeInOut',
      })
    }
    watch(
      () => [props.before, props.after],
      () => loaded.clear(),
    )
    watch(
      () => props.orientation,
      () => {
        rest()
        state.cancel()
      },
    )
    watch(
      () => state.dragging.value || props.disabled,
      (busy) => {
        if (busy) rest()
      },
    )
    onBeforeUnmount(rest)
    function drag(event: DragEvent) {
      if (event.phase === 'cancel') {
        state.cancel()
        return
      }
      if (event.phase === 'start' && !state.begin()) return
      if (!state.dragging.value) return
      if (extent() > 0) state.update(((vertical() ? event.y : event.x) / extent()) * 100)
      if (event.phase === 'end') state.end()
    }
    function key(event: KeyEvent) {
      if (event.alt || event.mod) return false
      if (event.key === 'Escape') {
        const held = state.dragging.value
        state.cancel()
        return held
      }
      const delta = ['ArrowRight', 'ArrowDown'].includes(event.key)
        ? 1
        : ['ArrowLeft', 'ArrowUp'].includes(event.key)
          ? -1
          : 0
      if (!delta && !['Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return false
      rest()
      const before = state.canonical.value
      state.update(
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? 100
            : before +
              (delta
                ? delta * props.step * (event.shift ? 10 : 1)
                : event.key === 'PageUp'
                  ? 10
                  : -10),
      )
      return true
    }
    return () => {
      const { colors } = theme.value
      const { target } = host.backend
      const ratio = state.canonical.value
      const { width, height } = size.value
      const cut = Math.round((extent() * ratio) / 100)
      const radius = resolveRadius(theme.value, 'md')
      const own = identityAttrs('MImageCompare', attrs)
      const caption = (text: string, end: boolean) =>
        h(
          'view',
          {
            justifySelf: end ? 'end' : 'start',
            alignSelf: end && vertical() ? 'end' : 'start',
            offsetX: end ? -14 : 14,
            offsetY: end && vertical() ? -14 : 14,
            paddingX: 12,
            paddingY: 6,
            radius: 8,
            backgroundColor: colors.surface,
            passthrough: true,
            accessibilityHidden: true,
          },
          [
            h('text', {
              text,
              fontSize: 13,
              fontWeight: '600',
              fontFamily: familyOf(theme.value, target),
              color: colors.text,
              maxLines: 1,
            }),
          ],
        )
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 10,
          ...own,
          role: own.role ?? 'group',
          label: own.label ?? props.label,
        },
        [
          h(
            'view',
            {
              ref: stage,
              layout: 'layers',
              aspectRatio: positiveSize(props.aspectRatio, 'aspectRatio'),
              radius,
              clip: true,
            },
            [
              h(MImage, {
                src: props.after,
                alt: props.afterLabel,
                aspectRatio: props.aspectRatio,
                radius,
                onLoad: () => shown('after'),
              }),
              clipBox(
                host,
                {
                  layout: 'layers',
                  justifySelf: 'start',
                  alignSelf: 'start',
                  width: vertical() ? width : cut,
                  height: vertical() ? cut : height,
                  passthrough: true,
                },
                [
                  h(MImage, {
                    src: props.before,
                    alt: props.beforeLabel,
                    width,
                    height,
                    radius,
                    native: { justifySelf: 'start', alignSelf: 'start' },
                    onLoad: () => shown('before'),
                  }),
                ],
              ),
              caption(props.beforeLabel, false),
              caption(props.afterLabel, true),
              h(
                'view',
                {
                  ref: divider,
                  absolute: true,
                  layout: 'layers',
                  passthrough: true,
                  accessibilityHidden: true,
                },
                [
                  h('view', {
                    backgroundColor: '#FFFFFF',
                    ...(vertical()
                      ? {
                          alignSelf: 'start',
                          height: 2,
                          offsetY: clamp(cut - 1, 0, Math.max(0, height - 2)),
                        }
                      : {
                          justifySelf: 'start',
                          width: 2,
                          offsetX: clamp(cut - 1, 0, Math.max(0, width - 2)),
                        }),
                  }),
                  h(
                    'view',
                    {
                      layout: 'layers',
                      width: knob,
                      height: knob,
                      radius: knob / 2,
                      backgroundColor: colors.surface,
                      shadow: '0 4 24 0 rgba(0, 0, 0, 0.25)',
                      ...(vertical()
                        ? {
                            justifySelf: 'center',
                            alignSelf: 'start',
                            offsetY: clamp(cut - knob / 2, 0, Math.max(0, height - knob)),
                          }
                        : {
                            justifySelf: 'start',
                            alignSelf: 'center',
                            offsetX: clamp(cut - knob / 2, 0, Math.max(0, width - knob)),
                          }),
                    },
                    [
                      h(MIcon, {
                        name: vertical() ? 'chevrons-up-down' : 'chevrons-left-right',
                        size: 20,
                        native: { alignSelf: 'center', justifySelf: 'center' },
                      }),
                    ],
                  ),
                ],
              ),
              h('press', {
                absolute: true,
                radius,
                label: `${props.label}: ${props.beforeLabel} ${Math.round(ratio)}%`,
                focusColor: colors.primary,
                cursor: props.disabled ? undefined : vertical() ? 'resize-y' : 'resize-x',
                disabled: props.disabled || undefined,
                onDrag: props.disabled ? undefined : drag,
                onKey: props.disabled ? undefined : key,
              }),
            ],
          ),
          h('text', {
            text: `${props.label} · ${Math.round(ratio)}%`,
            fontSize: 13,
            fontFamily: familyOf(theme.value, target),
            color: colors.muted,
            accessibilityHidden: true,
          }),
        ],
      )
    }
  },
})
