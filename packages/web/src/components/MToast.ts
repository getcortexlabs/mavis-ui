import { fontFamily } from '@getcortexlabs/mavis-core'
import {
  defineComponent,
  h,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  onMounted,
  ref,
  shallowRef,
  Teleport,
  Transition,
  watch,
  type PropType,
} from 'vue'
import {
  useAppToastHost,
  useButtonAction,
  toastProps,
  useMavisTheme,
  useToastCountdown,
  useToastHost,
} from '@getcortexlabs/mavis-core/vue'
import type { IconName, ToastSnapshot, ToastTone } from '@getcortexlabs/mavis-core'
import { useElementMoment } from '../component-motion.js'
import { useMotionEnvironment } from '../motion-environment.js'
import { useToastTransition } from '../toast-motion.js'
import { useMotionSurface } from '../use-motion-surface.js'
import { MIcon } from './MIcon.js'

const icons: Record<ToastTone, IconName> = {
  success: 'circle-check',
  error: 'circle-alert',
  warning: 'triangle-alert',
  info: 'info',
}
const tones = { success: 'success', error: 'danger', warning: 'warning', info: 'accent' } as const

const ToastIcon = defineComponent({
  props: { name: { type: String as PropType<IconName>, required: true }, tone: String },
  setup(props) {
    const element = ref<HTMLElement>()
    const { theme } = useMavisTheme()
    useElementMoment(
      element,
      () => props.name,
      'bump',
      'pop',
      () => theme.value.motion.enterDuration / 2,
    )
    return () =>
      h(
        'div',
        {
          ref: element,
          class: 'm-toast-icon',
          style: { backgroundColor: theme.value.colors.elevated },
        },
        [h(MIcon, { name: props.name, tone: props.tone as 'accent' })],
      )
  },
})

const ToastCountdown = defineComponent({
  props: {
    clock: { type: Object as PropType<ToastSnapshot['clock']>, default: undefined },
    duration: { type: Number, required: true },
    color: { type: String, required: true },
  },
  setup(props) {
    const element = shallowRef<HTMLElement>()
    const environment = useMotionEnvironment(element)
    const fill = useToastCountdown(
      () => props.clock,
      () => props.duration,
      () => environment.reduced,
    )
    const motion = useMotionSurface(() => fill)
    return () =>
      h('div', { ref: element, class: 'm-toast-countdown', 'aria-hidden': 'true' }, [
        h('div', {
          ...motion,
          class: 'm-toast-countdown-fill',
          style: { backgroundColor: props.color, transformOrigin: '0px 0px' },
        }),
      ])
  },
})

export const MToast = defineComponent({
  name: 'MToast',
  inheritAttrs: false,
  props: toastProps,
  setup(props) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const host = useToastHost(() => props.controller)
    const appToast = useAppToastHost()
    const countdown = () =>
      props.countdown ?? (appToast?.controller === props.controller ? appToast.countdown : false)
    const transition = useToastTransition({
      swipeable: () => props.swipeable,
      onSwipe: () => {
        const id = host.snapshot.value.message?.id
        if (id !== undefined) props.controller.dismiss(id)
      },
      onDrag: (dragging) => host.pause('drag', dragging),
    })
    const mounted = ref(false)
    const covered = ref(false)
    const top = ref(0)
    const announcement = ref('')
    let enteredId: number | undefined
    function announce() {
      const item = host.snapshot.value.message
      if (!covered.value && item && item.id === enteredId)
        announcement.value = [item.title, item.message].filter(Boolean).join('. ')
    }
    watch(covered, announce)
    let opener: HTMLElement | undefined
    let observer: MutationObserver | undefined
    let viewport: VisualViewport | null = null
    function updateVisibility() {
      host.pause('background', document.hidden)
    }
    function updateModal() {
      covered.value = Boolean(document.querySelector('dialog:modal'))
      host.pause('modal', covered.value)
    }
    function updateViewport() {
      top.value = viewport?.scale === 1 ? viewport.offsetTop : 0
    }
    function restoreFocus(element: Element) {
      if (element.contains(document.activeElement) && opener?.isConnected)
        opener.focus({ preventScroll: true })
    }
    let listening = false
    const start = () => {
      if (listening) return
      listening = true
      if (typeof document === 'undefined') return
      mounted.value = true
      updateVisibility()
      updateModal()
      document.addEventListener('visibilitychange', updateVisibility)
      observer = new MutationObserver(updateModal)
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['open'],
      })
      viewport = window.visualViewport
      viewport?.addEventListener('resize', updateViewport)
      viewport?.addEventListener('scroll', updateViewport)
      updateViewport()
      host.activate()
    }
    const stop = () => {
      listening = false
      mounted.value = false
      observer?.disconnect()
      if (typeof document !== 'undefined')
        document.removeEventListener('visibilitychange', updateVisibility)
      viewport?.removeEventListener('resize', updateViewport)
      viewport?.removeEventListener('scroll', updateViewport)
      host.deactivate()
    }
    onMounted(start)
    onActivated(start)
    onDeactivated(stop)
    onBeforeUnmount(stop)
    return () => {
      if (!mounted.value) return null
      const { colors, typography, radius } = theme.value
      const { message, visible } = host.snapshot.value
      const tone = message ? tones[message.tone] : 'accent'
      return h(Teleport, { to: 'body' }, [
        h(
          'div',
          {
            class: 'm-toast-host',
            hidden: covered.value,
            style: {
              top: `calc(${top.value + 16}px + env(safe-area-inset-top, 0px))`,
              '--m-focus': colors.primary,
            },
          },
          [
            // Keep the live region mounted before its text changes. The close control stays outside it.
            h(
              'span',
              {
                class: 'm-toast-announcement',
                role: 'status',
                'aria-live': 'polite',
                'aria-atomic': 'true',
              },
              announcement.value,
            ),
            h(
              Transition,
              {
                ...transition,
                name: 'm-toast',
                appear: true,
                onBeforeEnter: () => {
                  if (!message) return
                  host.begin(message.id)
                  opener =
                    document.activeElement instanceof HTMLElement
                      ? document.activeElement
                      : undefined
                  enteredId = undefined
                  announcement.value = ''
                },
                onAfterEnter: () => {
                  if (!message) return
                  enteredId = message.id
                  announce()
                  host.entered(message.id)
                },
                onBeforeLeave: (element: Element) => {
                  restoreFocus(element)
                  element.setAttribute('inert', '')
                  element.setAttribute('aria-hidden', 'true')
                  announcement.value = ''
                  host.pause('hover', false)
                  host.pause('focus', false)
                  host.pause('drag', false)
                },
                onAfterLeave: (element: Element) => {
                  transition.onAfterLeave(element)
                  if (message) host.left(message.id)
                },
              },
              {
                default: () =>
                  message && visible
                    ? h(
                        'div',
                        {
                          key: message.id,
                          class: 'm-toast',
                          'data-tone': message.tone,
                          'data-swipeable': props.swipeable || undefined,
                          style: {
                            backgroundColor: colors.surface,
                            color: colors.text,
                            borderColor: colors.border,
                            borderRadius: `${radius.lg}px`,
                            fontFamily: fontFamily(theme.value.typography.body.fontFamily, 'web'),
                            fontSize: `${typography.body.fontSize}px`,
                            lineHeight: typography.body.lineHeight,
                          },
                          onPointerenter: () => host.pause('hover', true),
                          onPointerleave: () => host.pause('hover', false),
                          onFocusin: () => host.pause('focus', true),
                          onFocusout: (event: FocusEvent) => {
                            if (
                              !(event.currentTarget as Element).contains(
                                event.relatedTarget as Node | null,
                              )
                            )
                              host.pause('focus', false)
                          },
                          onKeydown: (event: KeyboardEvent) => {
                            if (event.key === 'Escape') {
                              event.preventDefault()
                              event.stopPropagation()
                              props.controller.dismiss(message.id)
                            }
                          },
                        },
                        [
                          h(ToastIcon, { name: icons[message.tone], tone }),
                          h('div', { class: 'm-toast-copy' }, [
                            message.title
                              ? h('p', { class: 'm-toast-title' }, message.title)
                              : null,
                            h(
                              'p',
                              {
                                class: 'm-toast-message',
                                style: { color: message.title ? colors.muted : colors.text },
                              },
                              message.message,
                            ),
                          ]),
                          h(
                            'button',
                            {
                              type: 'button',
                              class: 'm-toast-close',
                              'aria-label': props.closeLabel,
                              style: { color: colors.muted },
                              onClick: () => props.controller.dismiss(message.id),
                            },
                            [h(MIcon, { name: 'x', tone: 'muted' })],
                          ),
                          countdown() && message.duration
                            ? h(ToastCountdown, {
                                clock: host.snapshot.value.clock,
                                duration: message.duration,
                                color: colors[tone],
                              })
                            : null,
                        ],
                      )
                    : null,
              },
            ),
          ],
        ),
      ])
    }
  },
})
