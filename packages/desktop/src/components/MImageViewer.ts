import { computed, defineComponent, h, ref, shallowRef, watch } from 'vue'
import {
  choiceKey,
  componentMotion,
  validateViewer,
  type ChoiceValue,
  type ViewerImage,
} from '@getcortexlabs/mavis-core'
import { imageViewerProps, useCachedActivity, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent, KeyEvent, NativeNode } from '../node.js'
import { shadowValue, typography } from '../style.js'
import { Anchored } from './anchored.js'
import { MButton } from './actions.js'
import { clamp, clipBox, fadeIn, identityAttrs, useSize } from './media-support.js'

const zoomStep = 0.5
const panStep = 48
/** How far a drag at the fitted size travels before it turns the page. */
const swipe = 60

type CloseReason = 'button' | 'escape' | 'gesture' | 'outside'

/**
 * Pictures in a grid that open one at a time above the screen, to be zoomed and moved with the
 * pointer or the keyboard. Closing gives the keyboard back to the picture that opened it.
 */
export const MImageViewer = defineComponent({
  name: 'MImageViewer',
  inheritAttrs: false,
  props: imageViewerProps,
  emits: {
    'update:modelValue': (_key: ChoiceValue) => true,
    'update:open': (_open: boolean) => true,
    close: (_reason: CloseReason) => true,
    error: (_image: ViewerImage) => true,
  },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const active = useCachedActivity()
    const panel = useNode()
    const stage = useNode()
    const area = useNode()
    const size = useSize(stage)
    const triggers = new Map<string, NativeNode>()
    const selected = computed(() => {
      validateViewer(props.images)
      return props.images.find((image) => image.key === props.modelValue) ?? props.images[0]
    })
    const requested = computed(
      () => props.open && !props.disabled && active.value && !!selected.value,
    )
    const scale = ref(1)
    const pan = shallowRef({ x: 0, y: 0 })
    const natural = shallowRef<{ width: number; height: number }>()
    const failed = ref(false)
    let origin = { x: 0, y: 0 }
    let shown: ViewerImage | undefined

    /** How far the picture may move at a zoom before one of its edges would leave the stage. */
    function reach(zoom = scale.value) {
      const { width, height } = size.value
      const picture = natural.value
      const fit = picture ? Math.min(width / picture.width, height / picture.height) : 1
      const drawn = picture
        ? { width: picture.width * fit, height: picture.height * fit }
        : { width, height }
      return {
        x: Math.max(0, (drawn.width * zoom - width) / 2),
        y: Math.max(0, (drawn.height * zoom - height) / 2),
      }
    }
    function moveTo(x: number, y: number, zoom = scale.value) {
      const limit = reach(zoom)
      pan.value = { x: clamp(x, -limit.x, limit.x), y: clamp(y, -limit.y, limit.y) }
    }
    function zoomTo(next: number) {
      if (failed.value) return
      const zoom = clamp(next, 1, Math.max(1, props.maxZoom))
      if (zoom === scale.value) return
      const ratio = zoom / scale.value
      scale.value = zoom
      moveTo(pan.value.x * ratio, pan.value.y * ratio, zoom)
    }
    function reset() {
      scale.value = 1
      pan.value = { x: 0, y: 0 }
    }
    function request(reason: CloseReason) {
      if (!requested.value) return
      emit('update:open', false)
      emit('close', reason)
    }
    function step(delta: number) {
      const index = props.images.findIndex((image) => image.key === selected.value?.key)
      const next = props.images[index + delta]
      if (next && !props.disabled) emit('update:modelValue', next.key)
    }
    function key(event: KeyEvent) {
      if (event.alt || event.mod) return false
      if (event.key === '+' || event.key === '=') zoomTo(scale.value + zoomStep)
      else if (event.key === '-') zoomTo(scale.value - zoomStep)
      else if (event.key === '0') reset()
      else if (event.key === 'Home' || event.key === 'End') {
        const edge = event.key === 'Home' ? props.images[0] : props.images.at(-1)
        if (edge && edge.key !== selected.value?.key) emit('update:modelValue', edge.key)
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const direction = event.key === 'ArrowRight' ? 1 : -1
        if (scale.value <= 1) step(direction)
        else moveTo(pan.value.x - direction * panStep, pan.value.y)
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        if (scale.value <= 1) return false
        moveTo(pan.value.x, pan.value.y + (event.key === 'ArrowUp' ? panStep : -panStep))
      } else return false
      return true
    }
    function drag(event: DragEvent) {
      if (event.phase === 'start') origin = pan.value
      if (event.phase === 'cancel') {
        pan.value = origin
        return
      }
      if (scale.value > 1) {
        moveTo(origin.x + event.dx, origin.y + event.dy)
        return
      }
      // At the fitted size a sideways drag turns the page, as a swipe does on a phone.
      if (event.phase === 'end' && Math.abs(event.dx) >= swipe)
        if (Math.abs(event.dx) > Math.abs(event.dy)) step(event.dx < 0 ? 1 : -1)
    }
    watch(
      () => (requested.value && selected.value ? selected.value : undefined),
      (image, previous) => {
        if (image?.key !== previous?.key || image?.src !== previous?.src) {
          reset()
          natural.value = undefined
          failed.value = false
        }
        shown = image ?? shown
      },
      { flush: 'sync' },
    )
    watch(
      requested,
      (open) => {
        if (open) return
        // The layer gives the keyboard back to what had it. When nothing had it, or that is gone,
        // the picture of the grid that was being shown takes it, as on the other renderers.
        host.afterLayout(() => {
          const current = host.backend.focused()
          const trigger = shown && triggers.get(choiceKey(shown.key))
          if (!current && trigger) host.backend.focus(trigger)
        })
      },
      { flush: 'post' },
    )
    watch(
      panel,
      (node) => {
        if (node)
          fadeIn(
            host,
            node,
            componentMotion(theme.value, 'overlay').duration,
            theme.value.motion.ease,
          )
      },
      { flush: 'post' },
    )
    watch(
      () => props.maxZoom,
      () => zoomTo(scale.value),
    )
    watch(size, () => moveTo(pan.value.x, pan.value.y))

    return () => {
      if (!Number.isFinite(props.maxZoom) || props.maxZoom < 1)
        throw new RangeError('maxZoom must be at least 1.')
      validateViewer(props.images)
      const { colors } = theme.value
      const { target } = host.backend
      const body = typography(theme.value, target, 'body')
      const image = requested.value ? selected.value : undefined
      const index = image ? props.images.indexOf(image) : -1
      const percent = Math.round(scale.value * 100)
      const own = identityAttrs('MImageViewer', attrs)
      const { width, height } = size.value
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          ...own,
          role: own.role ?? 'group',
          label: own.label ?? props.label,
        },
        [
          h(
            'view',
            { layout: 'grid', minColumnWidth: 150, gap: 12 },
            props.images.map((item) => {
              const name = choiceKey(item.key)
              return h(
                'press',
                {
                  key: name,
                  ref: (node: unknown) => {
                    if (node) triggers.set(name, node as NativeNode)
                    else triggers.delete(name)
                  },
                  direction: 'column',
                  align: 'stretch',
                  gap: 8,
                  paddingX: 6,
                  paddingY: 6,
                  radius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  opacity: props.disabled ? 0.45 : 1,
                  focusColor: colors.primary,
                  cursor: props.disabled ? undefined : 'pointer',
                  disabled: props.disabled || undefined,
                  role: 'button',
                  label: item.alt,
                  onPress: () => {
                    // The layer gives the keyboard back to the control that had it when it opened.
                    const trigger = triggers.get(name)
                    if (trigger) host.backend.focus(trigger)
                    emit('update:modelValue', item.key)
                    emit('update:open', true)
                  },
                },
                [
                  h('image', {
                    source: item.thumbnail ?? item.src,
                    fit: 'cover',
                    aspectRatio: item.aspectRatio ?? 1.5,
                    radius: 9,
                    backgroundColor: colors.elevated,
                    accessibilityHidden: true,
                  }),
                  h('text', {
                    text: item.alt,
                    ...body,
                    color: colors.text,
                    paddingX: 6,
                    paddingBottom: 4,
                    accessibilityHidden: true,
                  }),
                ],
              )
            }),
          ),
          image
            ? h(
                Anchored,
                {
                  open: true,
                  identifier: own.identifier ? `${String(own.identifier)}-dialog` : undefined,
                  label: props.label,
                  role: 'dialog',
                  scrim: '#0000008C',
                  initial: () => area.value,
                  onDismiss: (reason: 'escape' | 'outside') => request(reason),
                },
                {
                  default: ({ available }: { available: { width: number; height: number } }) =>
                    h(
                      'view',
                      {
                        ref: panel,
                        direction: 'column',
                        align: 'stretch',
                        gap: 12,
                        width: Math.min(available.width, 1040),
                        height: Math.min(available.height, 780),
                        paddingX: 16,
                        paddingY: 16,
                        radius: 16,
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                        shadow: shadowValue(theme.value.elevation.lg),
                      },
                      [
                        h(
                          'view',
                          { direction: 'row', justify: 'between', align: 'center', gap: 12 },
                          [
                            h('text', {
                              text: `${index + 1} / ${props.images.length} · ${image.alt}`,
                              ...body,
                              color: colors.text,
                              role: 'status',
                              width: 0,
                              grow: 1,
                              shrink: 1,
                            }),
                            h(MButton, {
                              text: props.closeLabel,
                              variant: 'secondary',
                              shrink: 0,
                              onClick: () => request('button'),
                            }),
                          ],
                        ),
                        clipBox(
                          host,
                          {
                            ref: stage,
                            layout: 'layers',
                            height: 0,
                            grow: 1,
                            radius: 12,
                            backgroundColor: colors.surface,
                          },
                          [
                            h('image', {
                              key: `${choiceKey(image.key)}:${image.src}`,
                              source: image.src,
                              fit: 'contain',
                              justifySelf: 'center',
                              alignSelf: 'center',
                              width: Math.round(width * scale.value),
                              height: Math.round(height * scale.value),
                              offsetX: Math.round(pan.value.x),
                              offsetY: Math.round(pan.value.y),
                              accessibilityHidden: true,
                              onLoad: (loaded: { width: number; height: number }) => {
                                natural.value = loaded
                                failed.value = false
                              },
                              onError: () => {
                                failed.value = true
                                natural.value = undefined
                                reset()
                                emit('error', image)
                              },
                            }),
                            failed.value
                              ? h('text', {
                                  text: props.errorLabel,
                                  ...body,
                                  color: colors.muted,
                                  textAlign: 'center',
                                  justifySelf: 'center',
                                  alignSelf: 'center',
                                  accessibilityHidden: true,
                                })
                              : null,
                            // The stage takes the keyboard and the pointer above the picture.
                            h('press', {
                              ref: area,
                              absolute: true,
                              role: 'img',
                              label: failed.value
                                ? `${image.alt}: ${props.errorLabel}`
                                : `${image.alt}, ${percent}%`,
                              focusColor: colors.primary,
                              cursor: scale.value > 1 ? 'grab' : undefined,
                              onKey: key,
                              onDrag: drag,
                            }),
                          ],
                        ),
                        h(
                          'view',
                          {
                            direction: 'row',
                            justify: 'center',
                            align: 'center',
                            wrap: true,
                            gap: 8,
                          },
                          [
                            h(MButton, {
                              icon: 'chevron-left',
                              accessibilityLabel: props.previousLabel,
                              variant: 'secondary',
                              disabled: index <= 0,
                              onClick: () => step(-1),
                            }),
                            h(MButton, {
                              icon: 'zoom-out',
                              accessibilityLabel: props.zoomOutLabel,
                              variant: 'ghost',
                              disabled: failed.value || scale.value <= 1,
                              onClick: () => zoomTo(scale.value - zoomStep),
                            }),
                            h(MButton, {
                              text: `${percent}%`,
                              accessibilityLabel: `${percent}% · ${props.resetLabel}`,
                              variant: 'ghost',
                              disabled: failed.value,
                              onClick: reset,
                            }),
                            h(MButton, {
                              icon: 'zoom-in',
                              accessibilityLabel: props.zoomInLabel,
                              variant: 'ghost',
                              disabled: failed.value || scale.value >= props.maxZoom,
                              onClick: () => zoomTo(scale.value + zoomStep),
                            }),
                            h(MButton, {
                              icon: 'chevron-right',
                              accessibilityLabel: props.nextLabel,
                              variant: 'secondary',
                              disabled: index >= props.images.length - 1,
                              onClick: () => step(1),
                            }),
                          ],
                        ),
                        image.caption
                          ? h('text', {
                              text: image.caption,
                              ...typography(theme.value, target, 'caption'),
                              color: colors.muted,
                              textAlign: 'center',
                            })
                          : null,
                      ],
                    ),
                },
              )
            : null,
        ],
      )
    }
  },
})
