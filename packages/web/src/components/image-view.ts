import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
} from 'vue'
import {
  imageProps,
  useHandover,
  useImageReturn,
  useImageFade,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import {
  checkPhotoZoom,
  momentMotion,
  resolveRadius,
  resolveDimension,
} from '@getcortexlabs/mavis-core'
import { boxStyle, webAttrs, length } from '../style.js'
import { useMotionSurface } from '../use-motion-surface.js'
import { registerMotionImage } from '../image-effects.js'
import { useMotionContext } from '../motion-context.js'
import { useConnectedMotion } from '../connected-motion.js'
import { relateWebGestures } from '../gesture-relate.js'
import { useSharedTag } from '../shared-navigation.js'
import { attachMotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { ArrivingContent } from './ArrivingContent.js'

// Comparison photos use the same decode, reveal, replacement and error paths.
// Only standalone images can opt into zoom and the shimmer while loading.
export function createImageView(features?: {
  useImageReveal: typeof import('@getcortexlabs/mavis-core/vue').useImageReveal
  zoomable: typeof import('@rafaelaugusto/jolt/web/zoom').zoomable
  LoadingDecoration: typeof import('./LoadingDecoration.js').LoadingDecoration
}) {
  return defineComponent({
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
      const imageReturn = useImageReturn(
        () => props.src,
        () => props.returnEntry,
      )
      // The picture shown before a new source: it stays under the next one until that one settles.
      const held = shallowRef<{ key: number; src: string; srcset?: string; sizes?: string }>()
      const handing = ref(false)
      const crossing = () => held.value !== undefined
      const reveal = features
        ? features.useImageReveal(() => props.reveal, true, crossing)
        : useImageFade(crossing)
      let handed: number | undefined
      const handover = useHandover(() => {
        if (held.value?.key !== handed) return
        held.value = undefined
        handing.value = false
      })
      const context = useMotionContext()
      const handoverMotion = useMotionSurface(
        () => (handing.value ? handover : undefined),
        undefined,
        context,
      )
      const status = ref<'loading' | 'ready' | 'error'>('loading')
      const shared = useSharedTag(
        () => (status.value === 'ready' ? props.sharedTag : undefined),
        () => undefined,
      )
      let generation = 0,
        alive = true
      let currentImage: HTMLImageElement | undefined,
        releaseImage: (() => void) | undefined,
        committing: string | undefined
      const zooms = () => !!features && props.zoom > 1
      const motion = useMotionSurface(
        () => (status.value === 'ready' && !zooms() ? (props.motionSurface ?? reveal) : undefined),
        undefined,
        context,
      )
      const photo = shallowRef<HTMLImageElement>()
      const syncPhoto = () => {
        photo.value = status.value === 'ready' && zooms() ? currentImage : undefined
      }
      watch(
        [status, held],
        ([value]) => {
          if (!held.value || value === 'loading') return
          handed = held.value.key
          handing.value = true
          void nextTick(() => {
            // Nothing to fade where motion is not connected: the next picture takes over at once.
            if (handing.value && !handover.available) {
              held.value = undefined
              handing.value = false
            }
          })
        },
        { flush: 'post' },
      )
      if (features) {
        watch(status, syncPhoto, { flush: 'post' })
        watch(
          () => [props.zoom, props.gesture, props.returnEntry],
          () => {
            photo.value = undefined
            void nextTick(syncPhoto)
          },
        )
        useConnectedMotion(photo, context, (runtime, target) => {
          const image = target as HTMLImageElement
          const zoom = features.zoomable(runtime, image, {
            viewport: image.parentElement!,
            scale: [1, props.zoom],
            doubleTap: Math.min(2.5, props.zoom),
            ...imageReturn(),
          })
          const entry = props.returnEntry
          const document = image.ownerDocument
          const cancelContact = () => {
            if (entry?.state === 'returning') entry.cancel()
            // Jolt freezes a cancelled gesture at its current pose. A base-scale
            // dismissal exposes the collection, so restore the photograph on blur.
            if (zoom.ready && zoom.state.scale <= 1.001 && (zoom.state.y || zoom.state.pending)) {
              zoom.cancel()
              zoom.reset(false)
            }
          }
          const visibility = () => {
            if (document.hidden) cancelContact()
          }
          if (entry) {
            document.defaultView?.addEventListener('blur', cancelContact)
            document.addEventListener('visibilitychange', visibility)
          }
          const slot = props.gesture
          const detach = slot
            ? attachMotionGesture(slot, { gesture: zoom, relate: relateWebGestures })
            : () => {}
          return () => {
            document.defaultView?.removeEventListener('blur', cancelContact)
            document.removeEventListener('visibilitychange', visibility)
            detach()
            zoom.dispose()
          }
        })
      }
      watch(
        () => [props.src, props.srcset, props.sizes] as const,
        (selection, previous) => {
          if (
            props.src === committing &&
            selection[1] === previous?.[1] &&
            selection[2] === previous?.[2]
          ) {
            committing = undefined
            return
          }
          if (
            previous &&
            status.value === 'ready' &&
            currentImage &&
            !zooms() &&
            props.reveal !== 'none'
          ) {
            held.value = {
              key: generation,
              src: previous[0],
              srcset: previous[1],
              sizes: previous[2],
            }
            handing.value = false
            // The picture is decoration now: its reveal, shared tag and zoom move on to the next.
            motion.onVnodeBeforeUnmount()
            shared.onVnodeBeforeUnmount()
            if (photo.value === currentImage) photo.value = undefined
          }
          generation++
          status.value = props.src.trim() ? 'loading' : 'error'
        },
        { flush: 'sync', immediate: true },
      )
      onBeforeUnmount(() => {
        alive = false
        generation++
        releaseImage?.()
      })
      return () => {
        if (!Number.isFinite(props.aspectRatio) || props.aspectRatio <= 0)
          throw new RangeError('aspectRatio must be finite and positive.')
        checkPhotoZoom(props.zoom, props.motionSurface)
        const current = generation,
          src = props.src
        const settle = (success: boolean, candidate?: string) => {
          if (!alive || current !== generation) return
          // The browser can select another srcset candidate without changing any Vue prop.
          if (candidate !== undefined && currentImage?.currentSrc !== candidate) return
          const next = success ? 'ready' : 'error'
          if (status.value === next) return
          status.value = next
          if (success) emit('load', src)
          else emit('error', src)
        }
        const radius = resolveRadius(theme.value, props.radius)
        return h(
          'div',
          mergeProps(webAttrs(attrs), {
            id: props.id,
            class: 'm-image',
            'data-state': status.value,
            'aria-hidden': props.accessibilityHidden || !props.alt || undefined,
            role: status.value === 'ready' ? undefined : 'img',
            'aria-label':
              status.value === 'ready'
                ? undefined
                : `${props.alt}: ${status.value === 'error' ? props.errorLabel : props.loadingLabel}`,
            style: {
              ...boxStyle(theme.value, props),
              position: 'relative',
              overflow: 'hidden',
              width: length(resolveDimension(props.width)) ?? '100%',
              aspectRatio: String(props.aspectRatio),
              borderRadius: `${radius}px`,
              backgroundColor: props.backgroundColor || theme.value.colors.elevated,
            },
          }),
          [
            held.value
              ? h('img', {
                  // The same element that showed the picture: it stays painted, as decoration.
                  key: held.value.key,
                  src: held.value.src,
                  srcset: held.value.srcset,
                  sizes: held.value.sizes,
                  alt: '',
                  'aria-hidden': 'true',
                  onVnodeMounted: handoverMotion.onVnodeMounted,
                  onVnodeUpdated: handoverMotion.onVnodeMounted,
                  onVnodeBeforeUnmount: (node) => {
                    handoverMotion.onVnodeBeforeUnmount()
                    if (currentImage === node.el) {
                      releaseImage?.()
                      releaseImage = undefined
                      currentImage = undefined
                    }
                  },
                  style: {
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: props.fit,
                    visibility: 'visible',
                  },
                })
              : null,
            src.trim()
              ? h('img', {
                  key: current,
                  'data-mavis-shared-tag': status.value === 'ready' ? props.sharedTag : undefined,
                  src,
                  srcset: props.srcset,
                  sizes: props.sizes,
                  loading: props.loading,
                  decoding: props.decoding,
                  fetchpriority: props.fetchpriority,
                  alt: props.alt,
                  onLoad: (event: Event) => {
                    const target = event.target as HTMLImageElement
                    const candidate = target?.currentSrc
                    if (target?.decode)
                      void target.decode().then(
                        () => settle(true, candidate),
                        () => settle(false, candidate),
                      )
                    else settle(true, candidate)
                  },
                  onError: () => settle(false),
                  onVnodeMounted: (node) => {
                    shared.onVnodeMounted(node)
                    const image = node.el as HTMLImageElement
                    currentImage = image
                    releaseImage?.()
                    releaseImage = registerMotionImage(image, {
                      current: () => alive && current === generation && currentImage === image,
                      async commit(destination) {
                        if (!alive || current !== generation || currentImage !== image) return false
                        const previous = props.src
                        committing = destination
                        emit('update:src', destination)
                        await nextTick()
                        const accepted =
                          alive &&
                          current === generation &&
                          currentImage === image &&
                          props.src === destination
                        committing = undefined
                        if (!accepted && current === generation && currentImage === image)
                          image.src = previous
                        return accepted
                      },
                    })
                    motion.onVnodeMounted(node)
                    if (image.complete) {
                      const candidate = image.currentSrc
                      if (image.naturalWidth && image.decode)
                        void image.decode().then(
                          () => settle(true, candidate),
                          () => settle(false, candidate),
                        )
                      else settle(image.naturalWidth > 0)
                    }
                  },
                  onVnodeBeforeUnmount: () => {
                    shared.onVnodeBeforeUnmount()
                    if (photo.value === currentImage) photo.value = undefined
                    motion.onVnodeBeforeUnmount()
                    releaseImage?.()
                    releaseImage = undefined
                    currentImage = undefined
                  },
                  style: {
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: props.fit,
                    visibility: status.value === 'ready' ? 'visible' : 'hidden',
                  },
                })
              : null,
            features && status.value === 'loading' && props.reveal === 'settle' && !held.value
              ? h(features.LoadingDecoration, {
                  kind: 'shimmer',
                  width: '100%',
                  height: '100%',
                  radius: 'none',
                  class: 'm-image-shimmer',
                  style: { position: 'absolute', inset: 0 },
                })
              : null,
            status.value === 'error' || (status.value === 'loading' && !held.value)
              ? h(
                  'span',
                  {
                    'aria-hidden': 'true',
                    style: {
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '16px',
                      color: theme.value.colors.muted,
                      fontSize: `${theme.value.typography.caption.fontSize}px`,
                      textAlign: 'center',
                    },
                  },
                  status.value === 'error' && props.reveal === 'settle'
                    ? h(
                        ArrivingContent,
                        { key: `error:${current}`, arrival: momentMotion(theme.value, 'arrive') },
                        () => props.errorLabel,
                      )
                    : status.value === 'error'
                      ? props.errorLabel
                      : props.loadingLabel,
                )
              : null,
          ],
        )
      }
    },
  })
}
