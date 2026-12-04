import { useDesktopRemoval } from './collection-motion.js'
import { defineComponent, h, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  avatarInitials,
  avatarSizes,
  componentMotion,
  replacementMotion,
} from '@getcortexlabs/mavis-core'
import { avatarGroupProps, avatarProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DesktopPlayback, NativeNode } from '../node.js'
import { familyOf, hostAttrs } from '../style.js'
import { MIcon } from './text.js'
import { fadeIn, identityAttrs } from './media-support.js'

/** A person or a team: a photo over initials, which stay until the photo can be shown. */
export const MAvatar = defineComponent({
  name: 'MAvatar',
  inheritAttrs: false,
  props: avatarProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const photo = useNode()
    const letters = useNode()
    const leaving = useNode()
    const ready = ref(false)
    const settled = ref(false)
    // The photo shown before a new source stays until the next one loads or fails.
    const held = shallowRef<{ key: number; source: string }>()
    let revision = 0
    let fade: DesktopPlayback | undefined
    let away: DesktopPlayback | undefined
    const cross = () => {
      const { enter } = replacementMotion(theme.value, 'fade')
      return {
        duration: enter.transition.duration,
        ease: theme.value.motion.ease,
        reducedMotion: host.reducedMotion(),
      }
    }
    watch(
      () => props.src,
      (_, previous) => {
        away?.cancel()
        held.value =
          ready.value && previous?.trim() ? { key: revision, source: previous.trim() } : undefined
        revision++
        fade?.cancel()
        ready.value = false
        settled.value = !props.src.trim()
      },
      { flush: 'sync' },
    )
    // Initials and photo cross: the initials fade out as a photo arrives and back as it leaves.
    let shown: boolean | undefined
    watch(
      [letters, () => !ready.value && (!held.value || settled.value)],
      ([node, visible]) => {
        if (!node) return
        host
          .motion(node)
          .animate(
            'opacity',
            visible ? 1 : 0,
            shown === undefined ? { reducedMotion: true } : cross(),
          )
        shown = visible
      },
      { flush: 'post', immediate: true },
    )
    watch(
      [settled, held],
      ([done]) => {
        const outgoing = held.value
        const node = leaving.value
        if (!done || !outgoing) return
        if (!node || host.reducedMotion()) {
          held.value = undefined
          return
        }
        away = host.motion(node).animate('opacity', 0, cross())
        void away.finished.then(() => {
          if (held.value === outgoing) held.value = undefined
        })
      },
      { flush: 'post' },
    )
    onBeforeUnmount(() => {
      revision++
      fade?.cancel()
      away?.cancel()
    })
    return () => {
      const { colors } = theme.value
      const size = avatarSizes[props.size]
      const radius = props.shape === 'circle' ? size / 2 : size / 4
      const current = revision
      const own = hostAttrs('MAvatar', props, attrs)
      const name = props.accessibilityLabel ?? props.name.trim()
      const hidden = props.accessibilityHidden || !name
      const initials = avatarInitials(props.name)
      const source = props.src.trim()
      return h(
        'view',
        {
          layout: 'layers',
          width: size,
          height: size,
          shrink: 0,
          alignSelf: 'start',
          radius,
          backgroundColor: colors.primarySoft,
          ...own,
          role: hidden ? undefined : (own.role ?? 'img'),
          label: hidden ? undefined : name,
          accessibilityHidden: hidden || undefined,
        },
        [
          initials
            ? h('text', {
                key: 'initials',
                ref: letters,
                text: initials,
                fontSize: Math.round(size * 0.34),
                fontWeight: '600',
                fontFamily: familyOf(theme.value, host.backend.target),
                color: colors.primary,
                textAlign: 'center',
                maxLines: 1,
                alignSelf: 'center',
                justifySelf: 'center',
                accessibilityHidden: true,
              })
            : h('view', { key: 'icon', ref: letters, alignSelf: 'center', justifySelf: 'center' }, [
                h(MIcon, { name: 'user-round', size: Math.round(size * 0.46), tone: 'primary' }),
              ]),
          held.value
            ? h('image', {
                key: held.value.key,
                ref: leaving,
                absolute: true,
                source: held.value.source,
                fit: 'cover',
                radius,
                accessibilityHidden: true,
              })
            : null,
          source
            ? h('image', {
                key: current,
                ref: photo,
                absolute: true,
                source,
                fit: 'cover',
                radius,
                accessibilityHidden: true,
                onLoad: () => {
                  if (current !== revision || ready.value) return
                  ready.value = true
                  settled.value = true
                  if (photo.value)
                    fade = fadeIn(host, photo.value, cross().duration, theme.value.motion.ease)
                },
                onError: () => {
                  if (current !== revision) return
                  ready.value = false
                  settled.value = true
                },
              })
            : null,
        ],
      )
    }
  },
})

/** People in a row that overlaps, with a count for those who do not fit. */
export const MAvatarGroup = defineComponent({
  name: 'MAvatarGroup',
  inheritAttrs: false,
  props: avatarGroupProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const group = useDesktopRemoval(() =>
      props.members.slice(0, props.maxVisible).map((person) => person.id),
    )
    const cells = new Map<string, NativeNode>()
    const fanned = ref(false)
    const spread = new Map<string, number>()
    const keep = (key: string) => (node: unknown) => {
      if (node) cells.set(key, node as NativeNode)
      else cells.delete(key)
    }
    // The stack opens from its middle under the pointer, so it does not grow to one side.
    watch(
      fanned,
      () => {
        for (const [key, node] of cells)
          host.motion(node).animate('x', fanned.value ? (spread.get(key) ?? 0) : 0, {
            duration: componentMotion(theme.value, 'selection').duration,
            ease: theme.value.motion.ease,
            reducedMotion: host.reducedMotion(),
          })
      },
      { flush: 'post' },
    )
    return () => {
      if (!Number.isInteger(props.maxVisible) || props.maxVisible < 1)
        throw new RangeError('maxVisible must be a positive integer.')
      const seen = new Set<string>()
      for (const person of props.members) {
        if (!person.id || seen.has(person.id))
          throw new TypeError('Avatar members require unique ids.')
        seen.add(person.id)
      }
      const { colors } = theme.value
      const visible = props.members.slice(0, props.maxVisible)
      const extra = props.members.length - visible.length
      const size = avatarSizes[props.size]
      const stride = Math.ceil(size * 0.82)
      const count = visible.length + Number(extra > 0)
      const gap = Math.max(4, Math.min(10, (size - stride) * 0.7))
      spread.clear()
      const cell = (key: string, index: number, content: ReturnType<typeof h>[]) => {
        spread.set(key, (index - (count - 1) / 2) * gap)
        return h(
          'view',
          {
            key,
            layout: 'layers',
            justifySelf: 'start',
            alignSelf: 'start',
            offsetX: index * stride,
            width: size,
            height: size,
          },
          [
            h('view', { ref: keep(key), layout: 'layers', width: size, height: size }, [
              ...content,
              // A ring in the colour of the surface separates each face from the one under it.
              h('view', {
                absolute: true,
                radius: size / 2,
                borderWidth: 2,
                borderColor: colors.surface,
                passthrough: true,
                accessibilityHidden: true,
              }),
            ]),
          ],
        )
      }
      const own = identityAttrs('MAvatarGroup', attrs, props.id)
      return h(
        'view',
        {
          layout: 'layers',
          ref: group,
          width: count ? size + (count - 1) * stride : 0,
          height: size,
          shrink: 0,
          alignSelf: 'start',
          ...own,
          role: own.role ?? 'group',
          onHover: (inside: boolean) => {
            fanned.value = inside
          },
        },
        [
          ...visible.map((person, index) =>
            cell('member:' + person.id, index, [
              h(MAvatar, { name: person.name, src: person.src, size: props.size }),
            ]),
          ),
          extra > 0
            ? cell('overflow', visible.length, [
                h('view', {
                  absolute: true,
                  radius: size / 2,
                  backgroundColor: colors.primary,
                }),
                h('text', {
                  text: '+' + extra,
                  fontSize: Math.round(size * 0.32),
                  fontWeight: '600',
                  fontFamily: familyOf(theme.value, host.backend.target),
                  color: colors.onPrimary,
                  textAlign: 'center',
                  maxLines: 1,
                  alignSelf: 'center',
                  justifySelf: 'center',
                  label: '+' + extra,
                }),
              ])
            : null,
        ],
      )
    }
  },
})
