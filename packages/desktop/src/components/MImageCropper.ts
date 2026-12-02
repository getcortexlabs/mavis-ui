import { computed, defineComponent, h, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  fitImageCrop,
  moveImageCrop,
  resolveRadius,
  resolveSpace,
  validateImageCrop,
  zoomImageCrop,
  type CropExport,
  type CropImage,
  type ImageCrop,
} from '@getcortexlabs/mavis-core'
import { imageCropperProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent, KeyEvent } from '../node.js'
import { typography } from '../style.js'
import { MButton } from './actions.js'
import { MText } from './text.js'
import { Track, clamp, identityAttrs, useSize } from './media-support.js'

/** The tallest the picture is shown, so a portrait one does not push the controls away. */
const tallest = 480
const shade = '#00000080'
const guide = '#FFFFFFB3'

const unrotated = (rotation: number) =>
  `MImageCropper crops a picture as it is on desktop: a rotation of ${rotation} degrees is not available.`
const noExport =
  'MImageCropper cannot encode a picture on desktop. The crop rectangle in modelValue is the result.'

/**
 * The whole picture with a crop frame of a fixed proportion over it: dragged or moved with the
 * arrow keys, made smaller with the zoom. The result is the rectangle, in pixels of the picture;
 * the hosts draw pictures but do not encode them, so there is no exported file on desktop.
 */
export const MImageCropper = defineComponent({
  name: 'MImageCropper',
  inheritAttrs: false,
  props: imageCropperProps,
  emits: {
    'update:modelValue': (_value: ImageCrop) => true,
    export: (_value: CropExport) => true,
    load: (_value: { width: number; height: number }) => true,
    error: (_value: { stage: 'load' | 'export'; message: string }) => true,
  },
  setup(props, { attrs, emit, expose }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const holder = useNode()
    const guides = useNode()
    const size = useSize(holder)
    const natural = shallowRef<CropImage>()
    const message = ref('')
    const broken = ref(false)
    const draft = shallowRef<ImageCrop>()
    const adjusting = ref(false)
    const handling = ref(false)
    let base: ImageCrop | undefined
    let generation = 0
    let lingering: ReturnType<typeof setTimeout> | undefined

    function fail(stage: 'load' | 'export', failure: unknown) {
      message.value = failure instanceof Error ? failure.message : String(failure)
      emit('error', { stage, message: message.value })
    }
    function settle() {
      base = undefined
      draft.value = undefined
      adjusting.value = false
    }
    // Keyboard, button and slider changes light the guides briefly, as a drag does.
    function glance() {
      if (lingering) clearTimeout(lingering)
      handling.value = true
      lingering = setTimeout(() => {
        lingering = undefined
        handling.value = false
      }, 700)
    }
    onBeforeUnmount(() => {
      if (lingering) clearTimeout(lingering)
    })
    watch(
      () => props.src,
      () => {
        generation++
        natural.value = undefined
        broken.value = false
        message.value = ''
        settle()
      },
      { flush: 'sync' },
    )
    watch(() => [props.disabled, props.modelValue, props.aspectRatio], settle, {
      flush: 'sync',
      deep: true,
    })
    const rotation = computed(() => props.modelValue?.rotation ?? 0)
    watch(rotation, (value, previous) => {
      if (!natural.value) return
      if (value) fail('load', unrotated(value))
      else if (message.value === unrotated(previous)) message.value = ''
    })
    const effective = computed(() => {
      const image = natural.value
      if (!image || rotation.value) return undefined
      const value = draft.value ?? props.modelValue ?? fitImageCrop(image, props.aspectRatio)
      return validateImageCrop(image, value, props.aspectRatio)
    })
    const zoom = computed(() =>
      natural.value && effective.value
        ? fitImageCrop(natural.value, props.aspectRatio).width / effective.value.width
        : 1,
    )
    watch(
      () => adjusting.value || handling.value,
      (lit) => {
        const node = guides.value
        if (!node) return
        host.motion(node).animate('opacity', lit ? 1 : 0.35, {
          duration: theme.value.motion.enterDuration * (lit ? 1 : 3),
          ease: 'easeOut',
          reducedMotion: !props.animated || host.reducedMotion(),
        })
      },
      { flush: 'post' },
    )

    function loaded(current: number, picture: { width: number; height: number }) {
      if (current !== generation) return
      try {
        if (picture.width * picture.height > 40000000)
          throw new RangeError('ImageCropper supports decoded images up to 40 megapixels.')
        if (!rotation.value)
          validateImageCrop(
            picture,
            props.modelValue ?? fitImageCrop(picture, props.aspectRatio),
            props.aspectRatio,
          )
      } catch (error) {
        broken.value = true
        fail('load', error)
        return
      }
      natural.value = { width: picture.width, height: picture.height }
      emit('load', { width: picture.width, height: picture.height })
      if (rotation.value) fail('load', unrotated(rotation.value))
    }
    function choose(value: ImageCrop, lit = true) {
      if (props.disabled || !natural.value) return
      validateImageCrop(natural.value, value, props.aspectRatio)
      if (lit) glance()
      emit('update:modelValue', value)
    }
    function pan(x: number, y: number) {
      const image = natural.value
      const crop = effective.value
      if (image && crop)
        choose(moveImageCrop(image, crop, (x * crop.width) / 20, (y * crop.height) / 20))
    }
    function zoomTo(value: number) {
      if (natural.value && effective.value)
        choose(zoomImageCrop(natural.value, effective.value, clamp(value, 1, 8)))
    }
    function reset() {
      if (natural.value) choose(fitImageCrop(natural.value, props.aspectRatio))
    }
    function drag(event: DragEvent, scale: number) {
      const image = natural.value
      if (!image || props.disabled || scale <= 0) return
      if (event.phase === 'start') {
        base = effective.value && { ...effective.value }
        adjusting.value = Boolean(base)
      }
      if (!base) return
      if (event.phase === 'cancel') {
        settle()
        return
      }
      draft.value = moveImageCrop(image, base, event.dx / scale, event.dy / scale)
      if (event.phase === 'end') {
        const value = draft.value
        settle()
        choose(value, false)
      }
    }
    function key(event: KeyEvent) {
      if (event.mod || event.alt) return false
      const steps: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }
      const move = steps[event.key]
      const factor = event.shift ? 5 : 1
      if (move) pan(move[0] * factor, move[1] * factor)
      else if (event.key === '+' || event.key === '=') zoomTo(zoom.value + 0.25)
      else if (event.key === '-') zoomTo(zoom.value - 0.25)
      else if (event.key === 'Escape' && base) settle()
      else return false
      return true
    }
    expose({
      /** The hosts draw pictures and do not encode them: the export is reported as an error. */
      export: async (): Promise<CropExport | undefined> => {
        fail('export', noExport)
        return undefined
      },
    })

    return () => {
      const { colors } = theme.value
      const { target } = host.backend
      const own = identityAttrs('MImageCropper', attrs, props.id)
      const image = natural.value
      const crop = effective.value
      const current = generation
      const proportion = image ? image.width / image.height : props.aspectRatio
      const width = Math.round(Math.min(size.value.width, tallest * proportion))
      const height = Math.round(width / proportion)
      const scale = image ? width / image.width : 0
      const idle = props.disabled || !crop
      const shaded = (geometry: Record<string, number>) =>
        h('view', {
          justifySelf: 'start',
          alignSelf: 'start',
          backgroundColor: shade,
          passthrough: true,
          accessibilityHidden: true,
          ...geometry,
        })
      const button = (text: string, action: () => void) =>
        h(MButton, { text, variant: 'ghost', size: 'sm', disabled: idle, onClick: action })
      const overlay = () => {
        if (!crop) return []
        const x = Math.round(crop.x * scale)
        const y = Math.round(crop.y * scale)
        const across = Math.min(width - x, Math.round(crop.width * scale))
        const down = Math.min(height - y, Math.round(crop.height * scale))
        const line = (vertical: boolean, at: number) =>
          h('view', {
            justifySelf: 'start',
            alignSelf: 'start',
            backgroundColor: guide,
            ...(vertical
              ? { width: 1, height: down, offsetX: at }
              : { width: across, height: 1, offsetY: at }),
          })
        return [
          shaded({ width, height: y }),
          shaded({ width, height: height - y - down, offsetY: y + down }),
          shaded({ width: x, height: down, offsetY: y }),
          shaded({ width: width - x - across, height: down, offsetX: x + across, offsetY: y }),
          h(
            'press',
            {
              key: 'frame',
              layout: 'layers',
              justifySelf: 'start',
              alignSelf: 'start',
              offsetX: x,
              offsetY: y,
              width: across,
              height: down,
              borderWidth: 1,
              borderColor: '#FFFFFF',
              focusColor: colors.primary,
              cursor: props.disabled ? undefined : 'grab',
              disabled: props.disabled || undefined,
              role: 'button',
              label: `${props.moveLabel}: ${Math.round(crop.x)}, ${Math.round(crop.y)}, ${Math.round(crop.width)} × ${Math.round(crop.height)}`,
              onDrag: props.disabled ? undefined : (event: DragEvent) => drag(event, scale),
              onKey: props.disabled ? undefined : key,
            },
            [
              h(
                'view',
                {
                  ref: guides,
                  absolute: true,
                  layout: 'layers',
                  opacity: 0.35,
                  passthrough: true,
                  accessibilityHidden: true,
                },
                [
                  line(true, Math.round(across / 3)),
                  line(true, Math.round((across * 2) / 3)),
                  line(false, Math.round(down / 3)),
                  line(false, Math.round((down * 2) / 3)),
                ],
              ),
            ],
          ),
        ]
      }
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
          h(MText, { text: props.label, variant: 'heading' }),
          h('view', { ref: holder, direction: 'column', align: 'center' }, [
            h(
              'view',
              {
                layout: 'layers',
                width,
                height,
                radius: resolveRadius(theme.value, 'md'),
                clip: true,
                backgroundColor: '#20232A',
              },
              [
                props.src && !broken.value
                  ? h('image', {
                      key: current,
                      absolute: true,
                      source: props.src,
                      fit: 'contain',
                      accessibilityHidden: true,
                      onLoad: (picture: { width: number; height: number }) =>
                        loaded(current, picture),
                      onError: () => {
                        if (current !== generation) return
                        broken.value = true
                        fail('load', `The picture at ${props.src.slice(0, 80)} could not be read.`)
                      },
                    })
                  : null,
                ...overlay(),
                crop
                  ? null
                  : h(
                      'view',
                      {
                        key: 'waiting',
                        absolute: true,
                        direction: 'column',
                        justify: 'center',
                        align: 'center',
                        paddingX: 16,
                        paddingY: 16,
                        passthrough: true,
                        accessibilityHidden: true,
                      },
                      [
                        h('text', {
                          text: message.value || props.loadingLabel,
                          ...typography(theme.value, target, 'caption'),
                          color: '#FFFFFFCC',
                          textAlign: 'center',
                          shrink: 1,
                        }),
                      ],
                    ),
              ],
            ),
          ]),
          message.value ? h(MText, { text: message.value, tone: 'danger', role: 'alert' }) : null,
          h(Track, {
            label: props.zoomLabel,
            modelValue: Number(zoom.value.toFixed(2)),
            min: 1,
            max: 8,
            step: 0.1,
            disabled: idle,
            'onUpdate:modelValue': zoomTo,
          }),
          h('view', { direction: 'row', gap: resolveSpace(theme.value, 'xs'), wrap: true }, [
            button(props.leftLabel, () => pan(-1, 0)),
            button(props.rightLabel, () => pan(1, 0)),
            button(props.upLabel, () => pan(0, -1)),
            button(props.downLabel, () => pan(0, 1)),
            button(props.resetLabel, reset),
          ]),
        ],
      )
    }
  },
})
