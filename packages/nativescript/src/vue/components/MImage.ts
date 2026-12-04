import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
} from 'nativescript-vue'
import type { EventData, View, ImageSource, Image } from '@nativescript/core'
import {
  createArrival,
  imageProps,
  useHandover,
  useImageReturn,
  useImageReveal,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { checkPhotoZoom, resolveRadius } from '@getcortexlabs/mavis-core'
import { attachMotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { zoomable, type Zoomable } from '@rafaelaugusto/jolt'
import { relateNativeGestures } from '../../native/gesture-relate'
import { loadAvatarImage } from '../../native/avatar-image'
import { MBox, MColumn } from './layout.js'
import { LoadingDecoration } from './LoadingDecoration.js'
import { MText } from './MText.js'
import { useMotionSurface } from '../use-motion-surface.js'
import { registerMotionImage } from '../../native/image-effects.js'

const Arrival = createArrival({ Box: MBox, Column: MColumn })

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
    const imageReturn = useImageReturn(
      () => props.src,
      () => props.returnEntry,
    )
    // The picture shown before a new source: it stays under the next one until that one settles.
    const held = shallowRef<{ key: number; source: ImageSource }>()
    const handing = ref(false)
    let handed: number | undefined
    const reveal = useImageReveal(
      () => props.reveal,
      false,
      () => held.value !== undefined,
    )
    const handover = useHandover(() => {
      if (held.value?.key !== handed) return
      held.value = undefined
      handing.value = false
    })
    const handoverMotion = useMotionSurface(() => (handing.value ? handover : undefined))
    const image = shallowRef<ImageSource | null>(null)
    const status = ref<'loading' | 'ready' | 'error'>('loading')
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
    let generation = 0,
      loaded = false
    let releaseImage: (() => void) | undefined,
      committing: string | undefined,
      currentImage: Image | undefined
    const motion = useMotionSurface(
      () => (props.zoom > 1 ? undefined : (props.motionSurface ?? reveal)),
      () => true,
      () => false,
      true,
    )
    let zoom: Zoomable | undefined,
      zoomRevision = 0,
      releaseZoomGesture: (() => void) | undefined
    function releaseZoom() {
      ++zoomRevision
      releaseZoomGesture?.()
      releaseZoomGesture = undefined
      zoom?.dispose()
      zoom = undefined
    }
    function startZoom(target: Image) {
      releaseZoom()
      if (props.zoom <= 1 || !target.isLoaded || !target.imageSource || !target.parent) return
      zoom = zoomable(target, {
        viewport: target.parent as View,
        scale: [1, props.zoom],
        doubleTap: Math.min(2.5, props.zoom),
        ...imageReturn(),
      })
      void connectZoom()
    }
    async function connectZoom() {
      const revision = zoomRevision
      // Android decodes after the first layout; Jolt builds its native driver a microtask later.
      await nextTick()
      await Promise.resolve()
      const slot = props.gesture
      if (revision !== zoomRevision || !zoom?.ready || releaseZoomGesture || !slot) return
      releaseZoomGesture = attachMotionGesture(slot, {
        gesture: zoom,
        relate: relateNativeGestures,
      })
    }
    watch(
      () => [props.zoom, props.gesture, props.returnEntry],
      () => {
        if (currentImage) startZoom(currentImage)
        else releaseZoom()
      },
    )
    async function load() {
      const shown = currentImage
      if (
        status.value === 'ready' &&
        image.value &&
        shown &&
        props.zoom <= 1 &&
        props.reveal !== 'none'
      ) {
        // The view that showed the picture stays as decoration; the component lets go of it.
        held.value = { key: generation, source: image.value }
        handing.value = false
        releaseZoom()
        motion.onUnloaded()
        releaseImage?.()
        releaseImage = undefined
        currentImage = undefined
        handoverMotion.onLoaded({ object: shown, eventName: 'loaded' } as EventData)
      }
      const current = ++generation,
        src = props.src
      image.value = null
      status.value = src.trim() ? 'loading' : 'error'
      if (!loaded || !src.trim()) return
      try {
        const result = await loadAvatarImage(src.trim())
        if (current !== generation || !loaded) return
        if (!result || result.width <= 0 || result.height <= 0)
          throw new Error('Image could not be decoded.')
        image.value = result
        status.value = 'ready'
        emit('load', src)
      } catch {
        if (current !== generation || !loaded) return
        status.value = 'error'
        emit('error', src)
      }
    }
    function unload() {
      releaseZoom()
      motion.onUnloaded()
      releaseImage?.()
      releaseImage = undefined
      currentImage = undefined
      loaded = false
      generation++
      image.value = null
      held.value = undefined
      handing.value = false
    }
    watch(
      () => props.src,
      () => {
        if (props.src === committing) {
          committing = undefined
          return
        }
        void load()
      },
      { flush: 'sync' },
    )
    onBeforeUnmount(unload)
    return () => {
      if (!Number.isFinite(props.aspectRatio) || props.aspectRatio <= 0)
        throw new RangeError('aspectRatio must be finite and positive.')
      checkPhotoZoom(props.zoom, props.motionSurface)
      const radius = resolveRadius(theme.value, props.radius)
      const box = Object.fromEntries(
        Object.entries(props).filter(
          ([key]) => !['zoom', 'gesture', 'sharedTag', 'returnEntry'].includes(key),
        ),
      )
      return h(
        MBox,
        mergeProps(attrs, {
          ...box,
          motionSurface: undefined,
          width: props.width ?? '100%',
          height: props.height,
          imageAspectRatio: props.height === undefined ? props.aspectRatio : 0,
          backgroundColor: props.backgroundColor || theme.value.colors.elevated,
          accessible: Boolean(props.alt),
          accessibilityRole: 'image',
          accessibilityLabel: props.alt,
          accessibilityHint:
            status.value === 'ready'
              ? ''
              : status.value === 'error'
                ? props.errorLabel
                : props.loadingLabel,
          accessibilityHidden: props.accessibilityHidden || !props.alt,
          onLoaded: () => {
            loaded = true
            void load()
          },
          onUnloaded: unload,
        }),
        () => [
          held.value
            ? h('Image', {
                key: held.value.key,
                imageSource: held.value.source,
                width: '100%',
                height: '100%',
                stretch: props.fit === 'cover' ? 'aspectFill' : 'aspectFit',
                borderRadius: radius,
                accessible: false,
                accessibilityHidden: true,
                onUnloaded: handoverMotion.onUnloaded,
              })
            : null,
          ...(image.value
            ? [
                h('Image', {
                  sharedTransitionTag: props.sharedTag,
                  key: generation,
                  imageSource: image.value,
                  width: '100%',
                  height: '100%',
                  stretch: props.fit === 'cover' ? 'aspectFill' : 'aspectFit',
                  borderRadius: radius,
                  accessible: false,
                  accessibilityHidden: true,
                  onLoaded(event: EventData) {
                    const target = event.object as Image,
                      current = generation
                    currentImage = target
                    releaseImage?.()
                    releaseImage = registerMotionImage(target, {
                      current: () =>
                        loaded &&
                        current === generation &&
                        currentImage === target &&
                        target.isLoaded,
                      async commit(destination, prepared) {
                        if (!loaded || current !== generation) return false
                        const previous = image.value
                        image.value = prepared ?? null
                        committing = destination
                        emit('update:src', destination)
                        await nextTick()
                        const accepted =
                          loaded && current === generation && props.src === destination
                        committing = undefined
                        if (!accepted && current === generation) {
                          image.value = previous
                          if (previous) target.imageSource = previous
                        }
                        return accepted
                      },
                    })
                    motion.onLoaded(event)
                    startZoom(target)
                  },
                  onLayoutChanged() {
                    if (zoom && !releaseZoomGesture) void connectZoom()
                  },
                  onUnloaded(event: EventData) {
                    if (event.object !== currentImage) return
                    releaseZoom()
                    motion.onUnloaded()
                    releaseImage?.()
                    releaseImage = undefined
                    currentImage = undefined
                  },
                }),
              ]
            : held.value && status.value === 'loading'
              ? []
              : [
                  ...(status.value === 'loading' && props.reveal === 'settle'
                    ? [
                        h(LoadingDecoration, {
                          key: 'shimmer',
                          kind: 'shimmer',
                          width: '100%',
                          height: '100%',
                          radius: 'none',
                        }),
                      ]
                    : []),
                  (() => {
                    const label = h(MText, {
                      text: status.value === 'error' ? props.errorLabel : props.loadingLabel,
                      tone: 'muted',
                      variant: 'caption',
                      accessibilityHidden: true,
                      style: { textAlignment: 'center', verticalAlignment: 'middle', padding: 16 },
                    })
                    return props.reveal === 'settle'
                      ? h(
                          Arrival,
                          {
                            key: `${status.value}:${generation}`,
                            animated: status.value === 'error',
                            verticalAlignment: 'middle',
                            isUserInteractionEnabled: false,
                          },
                          () => label,
                        )
                      : label
                  })(),
                ]),
        ],
      )
    }
  },
})
