import { useMotionSurface } from '../use-motion-surface.js'
import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
  registerElement,
} from 'nativescript-vue'
import {
  avatarProps,
  useMavisTheme,
  useAvatarPhoto,
  useFadeState,
  useHandover,
} from '@getcortexlabs/mavis-core/vue'
import { avatarSizes, avatarInitials, iconGlyph, iconFontFamily } from '@getcortexlabs/mavis-core'
import type { EventData, ImageSource, View } from '@nativescript/core'
import { loadAvatarImage } from '../../native/avatar-image'
import { useNativeViewAttrs } from '../accessibility.js'
import { MBox } from './layout.js'
import { MavisAvatarLabel } from '../../native/avatar-label'

registerElement('MavisAvatarLabel', () => MavisAvatarLabel)

export const MAvatar = defineComponent({
  name: 'MAvatar',
  inheritAttrs: false,
  props: avatarProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    // An Image mounts only once its source is decoded: each presentation settles into place.
    const photo = useAvatarPhoto(() => true, true)
    const motion = useMotionSurface(() => photo)
    const nativeAttrs = useNativeViewAttrs(props)
    const image = shallowRef<ImageSource | null>(null)
    const failed = ref(false)
    // The photo shown before a new source stays until the next one decodes or fails.
    const held = shallowRef<{ key: number; source: ImageSource }>()
    const handing = ref(false)
    let handed: number | undefined,
      shown: View | undefined,
      key = 0
    const handover = useHandover(() => {
      if (held.value?.key !== handed) return
      held.value = undefined
      handing.value = false
    })
    const handoverMotion = useMotionSurface(() => (handing.value ? handover : undefined))
    // Initials and photo cross: the initials fade out as a photo arrives and back as it leaves.
    const fade = useFadeState(() => !image.value && (!held.value || handing.value))
    const initials = useMotionSurface(() => fade)
    let request = 0
    watch(
      () => props.src,
      async (value) => {
        const current = ++request
        if (image.value && shown) {
          held.value = { key, source: image.value }
          handing.value = false
          motion.onUnloaded()
          handoverMotion.onLoaded({ object: shown, eventName: 'loaded' } as EventData)
          shown = undefined
        }
        image.value = null
        failed.value = false
        if (!value.trim()) return
        try {
          const result = await loadAvatarImage(value.trim())
          if (current !== request) return
          key = current
          image.value = result && result.width > 0 && result.height > 0 ? result : null
          failed.value = !image.value
        } catch {
          // Missing files, network failures and decode errors all keep the fallback.
          if (current === request) failed.value = true
        }
      },
      { immediate: true },
    )
    watch(
      [() => image.value !== null || failed.value || !props.src.trim(), held],
      ([settled]) => {
        if (!settled || !held.value) return
        handed = held.value.key
        handing.value = true
        void nextTick(() => {
          if (handing.value && !handover.available) {
            held.value = undefined
            handing.value = false
          }
        })
      },
      { flush: 'post' },
    )
    onBeforeUnmount(() => {
      request++
      image.value = null
      held.value = undefined
    })
    return () => {
      const size = avatarSizes[props.size]
      const radius = props.shape === 'circle' ? size / 2 : size / 4
      const letters = avatarInitials(props.name)
      const label = props.accessibilityLabel ?? props.name.trim()
      return h(
        MBox,
        mergeProps(attrs, nativeAttrs(), {
          width: size,
          height: size,
          radius,
          shrink: 0,
          backgroundColor: theme.value.colors.primarySoft,
          accessible: Boolean(label),
          accessibilityRole: 'image',
          accessibilityLabel: label,
          accessibilityHidden: nativeAttrs().accessibilityHidden || !label,
          style: { alignSelf: 'flex-start' },
        }),
        {
          default: () => [
            h('MavisAvatarLabel', {
              ...initials,
              key: 'initials',
              text: letters || iconGlyph('user-round'),
              textWrap: false,
              accessible: false,
              accessibilityHidden: true,
              iosAccessibilityAdjustsFontSize: false,
              style: {
                fontFamily: letters ? undefined : iconFontFamily,
                fontSize: Math.round(size * (letters ? 0.34 : 0.46)),
                fontWeight: '600',
                color: theme.value.colors.primary,
                textAlignment: 'center',
                verticalAlignment: 'middle',
              },
            }),
            held.value
              ? h('Image', {
                  key: held.value.key,
                  imageSource: held.value.source,
                  stretch: 'aspectFill',
                  width: size,
                  height: size,
                  borderRadius: radius,
                  accessible: false,
                  accessibilityHidden: true,
                  onUnloaded: handoverMotion.onUnloaded,
                })
              : null,
            image.value
              ? h('Image', {
                  key,
                  imageSource: image.value,
                  stretch: 'aspectFill',
                  width: size,
                  height: size,
                  borderRadius: radius,
                  accessible: false,
                  accessibilityHidden: true,
                  onLoaded: (event: EventData) => {
                    shown = event.object as View
                    motion.onLoaded(event)
                  },
                  onUnloaded: () => {
                    shown = undefined
                    motion.onUnloaded()
                  },
                })
              : null,
          ],
        },
      )
    }
  },
})
