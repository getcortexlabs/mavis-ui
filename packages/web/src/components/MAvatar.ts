import { fontFamily } from '@getcortexlabs/mavis-core'
import { defineComponent, h, mergeProps, nextTick, ref, shallowRef, watch } from 'vue'
import {
  avatarProps,
  useAvatarPhoto,
  useFadeState,
  useHandover,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useMotionContext } from '../motion-context.js'
import { useMotionSurface } from '../use-motion-surface.js'
import { avatarSizes, avatarInitials } from '@getcortexlabs/mavis-core'
import { webAttrs } from '../style.js'
import { MIcon } from './MIcon.js'

export const MAvatar = defineComponent({
  name: 'MAvatar',
  inheritAttrs: false,
  props: avatarProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const ready = ref(false)
    const failed = ref(false)
    const photo = useAvatarPhoto(() => ready.value)
    const context = useMotionContext()
    const motion = useMotionSurface(() => photo, undefined, context)
    // The photo shown before a new source stays until the next one decodes or fails.
    const held = shallowRef<{ key: number; src: string }>()
    const handing = ref(false)
    let handed: number | undefined
    const handover = useHandover(() => {
      if (held.value?.key !== handed) return
      held.value = undefined
      handing.value = false
    })
    const handoverMotion = useMotionSurface(
      () => (handing.value ? handover : undefined),
      undefined,
      context,
    )
    // Initials and photo cross: the initials fade out as a photo arrives and back as it leaves.
    const fade = useFadeState(() => !ready.value && (!held.value || handing.value))
    const initials = useMotionSurface(() => fade)
    let revision = 0
    watch(
      () => props.src,
      (_, previous) => {
        if (ready.value && previous?.trim()) {
          held.value = { key: revision, src: previous.trim() }
          handing.value = false
          // The photo's own surface moves on to the next image; the handover takes this one.
          motion.onVnodeBeforeUnmount()
        }
        revision++
        ready.value = false
        failed.value = false
      },
      { flush: 'sync' },
    )
    watch(
      [() => ready.value || failed.value || !props.src.trim(), held],
      ([settled]) => {
        if (!settled || !held.value) return
        handed = held.value.key
        handing.value = true
        void nextTick(() => {
          // Nothing to fade where motion is not connected: the next state takes over at once.
          if (handing.value && !handover.available) {
            held.value = undefined
            handing.value = false
          }
        })
      },
      { flush: 'post', immediate: true },
    )
    return () => {
      const size = avatarSizes[props.size]
      const current = revision
      const label = props.accessibilityLabel ?? props.name.trim()
      const hidden = props.accessibilityHidden || !label
      const letters = avatarInitials(props.name)
      const layer = {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
      } as const
      return h(
        'span',
        mergeProps(webAttrs(attrs), {
          id: props.id,
          class: 'm-avatar',
          role: hidden ? undefined : 'img',
          'aria-label': hidden ? undefined : label,
          'aria-hidden': hidden ? 'true' : undefined,
          style: {
            display: 'inline-grid',
            position: 'relative',
            overflow: 'hidden',
            width: `${size}px`,
            height: `${size}px`,
            flexShrink: 0,
            alignSelf: 'flex-start',
            borderRadius: props.shape === 'circle' ? '50%' : `${size / 4}px`,
            placeItems: 'center',
            color: theme.value.colors.primary,
            backgroundColor: theme.value.colors.primarySoft,
            fontFamily: fontFamily(theme.value.typography.body.fontFamily, 'web'),
            fontSize: `${Math.round(size * 0.34)}px`,
            fontWeight: 600,
            lineHeight: 1,
          },
        }),
        [
          h(
            'span',
            { ...initials, 'aria-hidden': 'true', style: { gridArea: '1 / 1' } },
            letters ||
              h(MIcon, { name: 'user-round', size: Math.round(size * 0.46), tone: 'primary' }),
          ),
          held.value
            ? h('img', {
                // The element that showed the photo stays painted while the next one settles.
                key: held.value.key,
                src: held.value.src,
                alt: '',
                'aria-hidden': 'true',
                draggable: false,
                'data-leaving': '',
                onVnodeMounted: handoverMotion.onVnodeMounted,
                onVnodeUpdated: handoverMotion.onVnodeMounted,
                onVnodeBeforeUnmount: handoverMotion.onVnodeBeforeUnmount,
                style: { ...layer, visibility: 'visible' },
              })
            : null,
          props.src.trim()
            ? h('img', {
                ...motion,
                key: revision,
                src: props.src.trim(),
                alt: '',
                'aria-hidden': 'true',
                draggable: false,
                ref: (element) => {
                  const image = element as HTMLImageElement | null
                  if (current === revision && image?.complete) {
                    ready.value = image.naturalWidth > 0
                    failed.value = !ready.value
                  }
                },
                style: { ...layer, visibility: ready.value ? 'visible' : 'hidden' },
                onLoad: (event: Event) => {
                  const image = event?.target as HTMLImageElement | null
                  const show = () => {
                    if (current === revision && (!image || image.naturalWidth > 0))
                      ready.value = true
                  }
                  // Reveal a decoded frame: a large photo can finish loading before it can paint.
                  const decoding = image?.decode?.()
                  if (decoding) void decoding.catch(() => {}).then(show)
                  else show()
                },
                onError: () => {
                  if (current !== revision) return
                  ready.value = false
                  failed.value = true
                },
              })
            : null,
        ],
      )
    }
  },
})
