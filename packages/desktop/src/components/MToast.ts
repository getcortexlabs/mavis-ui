import {
  Teleport,
  defineComponent,
  h,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  shallowRef,
  watch,
  type PropType,
} from 'vue'
import {
  toastMotion,
  toastSwipe,
  type IconName,
  type ToastMessage,
} from '@getcortexlabs/mavis-core'
import {
  toastProps,
  useAppToastHost,
  useButtonAction,
  useMavisTheme,
  useToastCountdown,
  useToastHost,
} from '@getcortexlabs/mavis-core/vue'
import type { ToastSnapshot, ToastTone } from '@getcortexlabs/mavis-core'
import { useDesktopHost, useNode } from '../context.js'
import { useMotionSurface } from '../motion.js'
import type { DesktopPlayback, DragEvent, NativeNode } from '../node.js'
import { shadowValue, typography } from '../style.js'
import { MButton } from './actions.js'
import { MIcon } from './text.js'
import { useKeyboardFocus, useReducedMotion, within } from './status-motion.js'

const icons: Record<ToastTone, IconName> = {
  success: 'circle-check',
  error: 'circle-alert',
  warning: 'triangle-alert',
  info: 'info',
}
const tones = { success: 'success', error: 'danger', warning: 'warning', info: 'accent' } as const

/** A line that drains with the real remaining time of the queue and holds while it is paused. */
const Countdown = defineComponent({
  props: {
    clock: { type: Object as PropType<ToastSnapshot['clock']>, default: undefined },
    duration: { type: Number, required: true },
    color: { type: String, required: true },
  },
  setup(props) {
    const reduced = useReducedMotion()
    const node = useNode()
    // The fill scales from its leading edge, where the desktop drivers anchor a scale (jolt#570).
    const fill = useToastCountdown(
      () => props.clock,
      () => props.duration,
      () => reduced.value,
    )
    useMotionSurface(() => fill, node)
    return () =>
      h('view', { layout: 'layers', height: 3, accessibilityHidden: true }, [
        h('view', { ref: node, radius: 999, backgroundColor: props.color }),
      ])
  },
})

/** One notification: it enters, waits for its owner to close it, and leaves. */
const Card = defineComponent({
  props: {
    message: { type: Object as PropType<ToastMessage>, required: true },
    leaving: Boolean,
    closeLabel: { type: String, required: true },
    countdown: Boolean,
    swipeable: Boolean,
    clock: { type: Object as PropType<ToastSnapshot['clock']>, default: undefined },
  },
  emits: {
    begin: () => true,
    entered: () => true,
    left: () => true,
    close: () => true,
    pause: (_reason: string, _paused: boolean) => true,
  },
  setup(props, { emit, expose }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const node = useNode()
    let active: DesktopPlayback[] = []
    let gone = false
    let exiting = false
    let entered = false
    // Where a drag last was, for the speed it is let go at.
    let last = { dx: 0, time: 0, velocity: 0 }
    const settle = (playbacks: DesktopPlayback[]) =>
      Promise.all(playbacks.map((playback) => playback.finished)).then((done) =>
        done.every(Boolean),
      )
    const cancel = () => {
      for (const playback of active.splice(0)) playback.cancel()
    }
    function enter(target: NativeNode) {
      emit('begin')
      const { from, enter } = toastMotion(theme.value)
      const motion = host.motion(target)
      motion.animate('opacity', from.opacity, { reducedMotion: true })
      motion.animate('y', host.reducedMotion() ? 0 : from.y, { reducedMotion: true })
      host.afterLayout(() => {
        if (gone || props.leaving) return
        const reducedMotion = host.reducedMotion()
        active = [
          motion.animate('opacity', 1, {
            duration: enter.duration,
            ease: 'easeOut',
            reducedMotion,
          }),
          motion.animate('y', 0, { duration: enter.duration, ease: 'easeOut', reducedMotion }),
        ]
        void settle(active).then(() => {
          if (gone || props.leaving || entered) return
          entered = true
          emit('entered')
        })
      })
    }
    function leave(target: NativeNode, away = 0) {
      exiting = true
      cancel()
      const { to, leave } = toastMotion(theme.value)
      const motion = host.motion(target)
      const reducedMotion = host.reducedMotion()
      active = [
        motion.animate('opacity', 0, { duration: leave.duration, ease: leave.ease, reducedMotion }),
        away
          ? motion.animate('x', away, { duration: leave.duration, ease: 'easeOut', reducedMotion })
          : motion.animate('y', reducedMotion ? 0 : to.y, {
              duration: leave.duration,
              ease: leave.ease,
              reducedMotion,
            }),
      ]
      void settle(active).then(() => {
        if (!gone) emit('left')
      })
    }
    function drag(event: DragEvent) {
      const target = node.value
      if (!props.swipeable || props.leaving || exiting || !target) return
      const motion = host.motion(target)
      if (event.phase === 'start') {
        cancel()
        last = { dx: 0, time: Date.now(), velocity: 0 }
        emit('pause', 'drag', true)
        return
      }
      if (event.phase === 'move') {
        const now = Date.now()
        if (now > last.time) last.velocity = ((event.dx - last.dx) / (now - last.time)) * 1000
        last = { ...last, dx: event.dx, time: now }
        motion.animate('x', event.dx, { reducedMotion: true })
        return
      }
      emit('pause', 'drag', false)
      const direction = event.phase === 'end' ? toastSwipe(event.dx, last.velocity) : 0
      if (direction) {
        const width = target.frame?.width ?? 0
        leave(target, toastMotion(theme.value).away(direction, width).x)
        emit('close')
        return
      }
      active = [
        motion.animate('x', 0, {
          duration: theme.value.motion.releaseDuration,
          ease: 'easeOut',
          reducedMotion: host.reducedMotion(),
        }),
      ]
    }
    watch(
      node,
      (target) => {
        if (target) enter(target)
      },
      { flush: 'post' },
    )
    watch(
      () => props.leaving,
      (leaving) => {
        if (!leaving || exiting) return
        if (node.value) leave(node.value)
        else emit('left')
      },
      { flush: 'post' },
    )
    onBeforeUnmount(() => {
      gone = true
      cancel()
    })
    expose({
      get node() {
        return node.value
      },
    })
    return () => {
      const { colors, radius } = theme.value
      const { message } = props
      const tone = tones[message.tone]
      const target = host.backend.target
      return h(
        'view',
        {
          ref: node,
          identifier: `toast-${message.id}`,
          direction: 'column',
          gap: 12,
          width: '100%',
          maxWidth: 440,
          paddingX: 16,
          paddingY: 16,
          radius: radius.lg,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          shadow: shadowValue(theme.value.elevation.md),
          role: 'status',
          label: [message.title, message.message].filter(Boolean).join('. '),
          accessibilityHidden: props.leaving || undefined,
          onHover: (inside: boolean) => emit('pause', 'hover', inside),
          onDrag: props.swipeable ? drag : undefined,
        },
        [
          h('view', { direction: 'row', gap: 12, align: 'start' }, [
            h(
              'view',
              {
                layout: 'layers',
                width: 40,
                height: 40,
                radius: 999,
                shrink: 0,
                backgroundColor: colors.elevated,
                accessibilityHidden: true,
              },
              [
                h(MIcon, {
                  name: icons[message.tone],
                  tone,
                  native: { alignSelf: 'center', justifySelf: 'center' },
                }),
              ],
            ),
            h('view', { direction: 'column', gap: 4, grow: 1, width: 0, paddingTop: 2 }, [
              message.title
                ? h('text', {
                    text: message.title,
                    ...typography(theme.value, target, 'body', '600'),
                    color: colors.text,
                  })
                : null,
              h('text', {
                text: message.message,
                ...typography(theme.value, target, 'body'),
                color: message.title ? colors.muted : colors.text,
              }),
            ]),
            h(MButton, {
              icon: 'x',
              size: 'sm',
              variant: 'ghost',
              accessibilityLabel: props.closeLabel,
              shrink: 0,
              onClick: () => emit('close'),
            }),
          ]),
          props.countdown && message.duration
            ? h(Countdown, { clock: props.clock, duration: message.duration, color: colors[tone] })
            : null,
        ],
      )
    }
  },
})

/**
 * Hosts the notifications of a Toast controller in the window, above the screen. The queue of
 * core owns the order and the clock; this presents one notification at a time.
 */
export const MToast = defineComponent({
  name: 'MToast',
  inheritAttrs: false,
  props: toastProps,
  setup(props) {
    useButtonAction()
    const host = useDesktopHost()
    const queue = useToastHost(() => props.controller)
    const appToast = useAppToastHost()
    const countdown = () =>
      props.countdown ?? (appToast?.controller === props.controller ? appToast.countdown : false)
    const presented = shallowRef<ToastMessage>()
    const leaving = ref(false)
    const card = shallowRef<{ node?: NativeNode }>()
    const mounted = ref(false)
    let opener: NativeNode | null = null
    let focused = false

    watch(
      () => queue.snapshot.value,
      (snapshot) => {
        const next = snapshot.visible ? snapshot.message : undefined
        const current = presented.value
        if (current && current.id !== next?.id) {
          // A host that is no longer active leaves at once; a closing message plays its exit.
          if (!snapshot.message) {
            presented.value = undefined
            leaving.value = false
          } else leaving.value = true
          return
        }
        if (!current && next) {
          opener = host.backend.focused()
          presented.value = next
          leaving.value = false
        }
      },
      { immediate: true },
    )
    useKeyboardFocus((node) => {
      const inside = within(card.value?.node, node)
      if (inside === focused) return
      focused = inside
      queue.pause('focus', inside)
    })
    const stopKeys = host.onKey((event) => {
      if (event.key !== 'Escape' || !presented.value || leaving.value) return false
      if (!within(card.value?.node, host.backend.focused())) return false
      props.controller.dismiss(presented.value.id)
      return true
    })
    function giveBackKeyboard() {
      const node = card.value?.node
      if (!node || !within(node, host.backend.focused())) return
      let attached = false
      for (let current = opener; current; current = current.parent)
        if (current === host.root) attached = true
      host.backend.focus(attached ? opener : null)
    }
    const start = () => {
      if (mounted.value) return
      mounted.value = true
      queue.activate()
    }
    const stop = () => {
      if (!mounted.value) return
      mounted.value = false
      queue.deactivate()
    }
    onMounted(start)
    onActivated(start)
    onDeactivated(stop)
    onBeforeUnmount(() => {
      stopKeys()
      stop()
    })
    return () => {
      const message = presented.value
      if (!mounted.value || !message) return null
      const insets = host.backend.insets()
      return h(Teleport, { to: host.overlay }, [
        h(
          'view',
          {
            hollow: true,
            alignSelf: 'start',
            direction: 'column',
            align: 'center',
            paddingX: 16,
            paddingTop: 16 + insets.top,
          },
          [
            h(Card, {
              key: message.id,
              ref: card,
              message,
              leaving: leaving.value,
              closeLabel: props.closeLabel,
              countdown: Boolean(countdown()),
              swipeable: props.swipeable,
              clock: queue.snapshot.value.clock,
              onBegin: () => queue.begin(message.id),
              onEntered: () => {
                queue.entered(message.id)
                host.backend.announce([message.title, message.message].filter(Boolean).join('. '))
              },
              onLeft: () => {
                giveBackKeyboard()
                focused = false
                presented.value = undefined
                leaving.value = false
                queue.pause('hover', false)
                queue.pause('focus', false)
                queue.left(message.id)
              },
              onClose: () => props.controller.dismiss(message.id),
              onPause: (reason: string, paused: boolean) => queue.pause(reason, paused),
            }),
          ],
        ),
      ])
    }
  },
})
