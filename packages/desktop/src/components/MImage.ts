import { defineComponent, h, onBeforeUnmount, ref, watch } from 'vue'
import { checkPhotoZoom } from '@getcortexlabs/mavis-core'
import {
  imageProps,
  imageRevealMotion,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { useMotionSurface } from '../motion.js'
import type { DesktopPlayback } from '../node.js'
import { boxProps, hostAttrs, typography } from '../style.js'
import { fadeIn } from './media-support.js'

/** A picture in a frame that keeps its place while it loads and when it fails. */
export const MImage = defineComponent({
  name: 'MImage',
  inheritAttrs: false,
  props: imageProps,
  emits: {
    load: (_src: string) => true,
    error: (_src: string) => true,
    'update:src': (_src: string) => true,
  },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const shrink = useLayoutShrink()
    const photo = useNode()
    const status = ref<'loading' | 'ready' | 'error'>('loading')
    let generation = 0
    let fade: DesktopPlayback | undefined
    // As on the other renderers, an application surface moves the photo once it can be shown.
    useMotionSurface(() => (status.value === 'ready' ? props.motionSurface : undefined), photo)
    watch(
      () => props.src,
      (src) => {
        generation++
        fade?.cancel()
        status.value = src.trim() ? 'loading' : 'error'
      },
      { flush: 'sync', immediate: true },
    )
    onBeforeUnmount(() => {
      generation++
      fade?.cancel()
    })
    return () => {
      if (!Number.isFinite(props.aspectRatio) || props.aspectRatio <= 0)
        throw new RangeError('aspectRatio must be finite and positive.')
      checkPhotoZoom(props.zoom, props.motionSurface)
      const current = generation
      const src = props.src
      const { colors } = theme.value
      const settle = (ready: boolean) => {
        if (current !== generation) return
        const next = ready ? 'ready' : 'error'
        if (status.value === next) return
        status.value = next
        if (!ready) {
          emit('error', src)
          return
        }
        emit('load', src)
        // An application surface replaces the built-in reveal, as on the other renderers.
        const recipe = props.motionSurface
          ? undefined
          : imageRevealMotion(theme.value, props.reveal)
        if (recipe && photo.value)
          fade = fadeIn(host, photo.value, recipe.transition.duration, theme.value.motion.ease)
      }
      const box = boxProps(theme.value, props, shrink.value)
      const own = hostAttrs('MImage', props, attrs)
      const name = props.accessibilityLabel ?? props.alt
      const hidden = props.accessibilityHidden || !name.trim()
      const waiting = status.value === 'error' ? props.errorLabel : props.loadingLabel
      return h(
        'view',
        {
          layout: 'layers',
          grow: box.grow,
          shrink: box.shrink,
          paddingX: box.paddingX,
          paddingY: box.paddingY,
          width: box.width ?? '100%',
          height: box.height,
          aspectRatio: box.height === undefined ? props.aspectRatio : undefined,
          radius: box.radius,
          backgroundColor: props.backgroundColor ?? colors.elevated,
          state: status.value,
          ...own,
          role: hidden ? undefined : (own.role ?? 'img'),
          label: hidden ? undefined : status.value === 'ready' ? name : `${name}: ${waiting}`,
          accessibilityHidden: hidden || undefined,
        },
        [
          src.trim()
            ? h('image', {
                key: current,
                ref: photo,
                absolute: true,
                source: src,
                fit: props.fit,
                radius: box.radius,
                accessibilityHidden: true,
                onLoad: () => settle(true),
                onError: () => settle(false),
              })
            : null,
          status.value === 'ready'
            ? null
            : h(
                'view',
                {
                  key: 'state',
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
                    text: waiting,
                    ...typography(theme.value, host.backend.target, 'caption'),
                    color: colors.muted,
                    textAlign: 'center',
                    shrink: 1,
                  }),
                ],
              ),
        ],
      )
    }
  },
})
