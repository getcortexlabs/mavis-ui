import {
  useAppToastHost,
  useButtonAction,
  useComponentMoment,
  useToastCountdown,
  themeKey,
  type MavisThemeContext,
} from '@getcortexlabs/mavis-core/vue'
import {
  provide,
  defineComponent,
  h,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  ref,
  watch,
  type PropType,
} from 'nativescript-vue'
import { Application, isIOS, Utils, type EventData, type View } from '@nativescript/core'
import { drag, type Drag } from '@rafaelaugusto/jolt'
import { JoltTransition } from '@rafaelaugusto/jolt/vue'
import {
  toastProps,
  useMavisTheme,
  useToastHost,
  useTouchPrediction,
} from '@getcortexlabs/mavis-core/vue'
import { toastMotion, toastSwipe, type IconName, type ToastTone } from '@getcortexlabs/mavis-core'
import { useLayerHost } from '../layers.js'
import { useMotionEnvironment } from '../use-motion-environment.js'
import { announceToast, toastReaderActive } from '../../native/toast'
import { observeCheckbox } from '../../native/checkbox'
import { MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MIcon } from './MIcon.js'
import { MButton } from './MButton.js'

const icons: Record<ToastTone, IconName> = {
  success: 'circle-check',
  error: 'circle-alert',
  warning: 'triangle-alert',
  info: 'info',
}
const tones = { success: 'success', error: 'danger', warning: 'warning', info: 'accent' } as const

type Bridge = {
  context: MavisThemeContext
  host: ReturnType<typeof useToastHost>
  theme: ReturnType<typeof useMavisTheme>['theme']
  props: Readonly<{
    controller: import('@getcortexlabs/mavis-core').ToastController
    closeLabel: string
    countdown: boolean | undefined
    swipeable: boolean
  }>
  countdown: () => boolean
  predict: boolean
}
const ToastLayer = defineComponent({
  name: 'MToastLayer',
  props: { bridge: { type: Object as PropType<Bridge>, required: true }, covered: Boolean },
  setup(props) {
    provide(themeKey, props.bridge.context)
    const { host, theme } = props.bridge
    const width = ref(320)
    const height = ref(600)
    const swipe = ref(0)
    const environment = useMotionEnvironment()
    const icon = useComponentMoment(undefined, 'pop', { appear: 'pop' })
    const countdown = useToastCountdown(
      () => host.snapshot.value.clock,
      () => host.snapshot.value.message?.duration ?? 0,
      () => environment.state.reduced,
    )
    let gesture: Drag | undefined
    function release() {
      gesture?.dispose()
      gesture = undefined
      host.pause('drag', false)
    }
    function follow(panel: View, id: number) {
      release()
      if (!props.bridge.props.swipeable) return
      gesture = drag(panel, {
        axis: 'x',
        predict: props.bridge.predict,
        onStart: () => host.pause('drag', true),
        onCancel: () => host.pause('drag', false),
        onRelease: (event) => {
          host.pause('drag', false)
          const direction = toastSwipe(event.x, event.velocityX)
          if (!direction) return
          event.animation.stop()
          swipe.value = direction
          props.bridge.props.controller.dismiss(id)
        },
      })
    }
    let enteredId: number | undefined
    let announcedId: number | undefined
    let root: View | undefined
    let parent: View | undefined
    let focus: ReturnType<typeof observeCheckbox> | undefined
    const size = () => {
      const bounds = parent?.getActualSize()
      if (bounds) {
        // The parent includes iOS safe areas even though Core lays this layer inside them.
        const insets = isIOS ? parent?.getSafeAreaInsets() : undefined
        const horizontal = insets
          ? Utils.layout.toDeviceIndependentPixels(insets.left + insets.right)
          : 0
        const vertical = insets
          ? Utils.layout.toDeviceIndependentPixels(insets.top + insets.bottom)
          : 0
        width.value = Math.max(0, Math.min(440, bounds.width - horizontal - 32))
        height.value = Math.max(48, bounds.height - vertical - 32)
      }
    }
    let background = false
    const suspend = () => {
      background = true
      host.pause('background', true)
    }
    const resume = () => {
      background = false
      if (root?.isLoaded) host.pause('background', false)
    }
    Application.on(Application.suspendEvent, suspend)
    Application.on(Application.resumeEvent, resume)
    function unload() {
      parent?.off('layoutChanged', size)
      release()
      environment.handlers.onUnloaded()
      focus?.dispose()
      focus = undefined
      root = parent = undefined
      // NativeScript also unloads the page when the app enters the background.
      if (!background) host.deactivate()
    }
    function announce() {
      const item = host.snapshot.value.message
      if (!root || props.covered || !item || item.id !== enteredId || item.id === announcedId)
        return
      announceToast(root, [item.title, item.message].filter(Boolean).join('. '))
      announcedId = item.id
    }
    watch(
      () => props.covered,
      (covered) => {
        host.pause('modal', covered)
        if (!covered) announce()
      },
      { immediate: true },
    )
    onBeforeUnmount(() => {
      unload()
      host.deactivate()
      Application.off(Application.suspendEvent, suspend)
      Application.off(Application.resumeEvent, resume)
    })
    return () => {
      const { colors, radius } = theme.value
      const { message, visible } = host.snapshot.value
      const tone = message ? tones[message.tone] : 'accent'
      const motion = toastMotion(theme.value)
      return h(
        'MavisBox',
        {
          width: width.value,
          margin: 16,
          verticalAlignment: 'top',
          horizontalAlignment: 'center',
          visibility: props.covered || !message ? 'collapse' : 'visible',
          accessibilityHidden: props.covered || !message,
          onLoaded: (event: EventData) => {
            root = event.object as View
            parent = root.parent as View
            size()
            parent?.on('layoutChanged', size)
            environment.handlers.onLoaded()
            host.pause('background', background)
            host.pause('modal', props.covered)
            host.activate()
          },
          onUnloaded: unload,
        },
        [
          h(
            JoltTransition,
            {
              appear: true,
              enter: [
                { opacity: [0, 1], y: [motion.from.y, 0], scale: [motion.from.scale, 1] },
                motion.enter,
              ],
              leave: swipe.value
                ? [motion.away(swipe.value, width.value), motion.swipe]
                : [motion.to, motion.leave],
              onBeforeEnter: () => {
                swipe.value = 0
                if (message) host.begin(message.id)
              },
              onAfterEnter: () => {
                if (!message) return
                host.pause('reader', toastReaderActive())
                enteredId = message.id
                announce()
                host.entered(message.id)
              },
              onBeforeLeave: (element: { nativeView?: View }) => {
                release()
                if (element.nativeView) element.nativeView.accessibilityHidden = true
              },
              onAfterLeave: () => {
                if (message) host.left(message.id)
              },
            },
            {
              default: () =>
                message && visible
                  ? h(
                      'MavisBox',
                      {
                        key: message.id,
                        columns: '40,*,44',
                        padding: 16,
                        borderWidth: 1,
                        borderColor: colors.border,
                        borderRadius: radius.lg,
                        backgroundColor: colors.surface,
                        style: isIOS ? { boxShadow: '0 6 18 0 rgba(26, 15, 25, 0.12)' } : undefined,
                        onLoaded: (event: EventData) => follow(event.object as View, message.id),
                        onUnloaded: release,
                      },
                      [
                        h(
                          MBox,
                          {
                            col: 0,
                            width: 40,
                            height: 40,
                            radius: 'full',
                            backgroundColor: colors.elevated,
                            verticalAlignment: 'top',
                            motionSurface: icon.surface,
                          },
                          {
                            default: () =>
                              h(MIcon, {
                                name: icons[message.tone],
                                tone,
                                horizontalAlignment: 'center',
                                verticalAlignment: 'middle',
                              }),
                          },
                        ),
                        h(
                          'ScrollView',
                          {
                            col: 1,
                            marginLeft: 12,
                            style: { maxHeight: height.value - 34 },
                          },
                          [
                            h(
                              MColumn,
                              {
                                gap: 'xs',
                                verticalAlignment: 'top',
                              },
                              {
                                default: () => [
                                  message.title
                                    ? h(MText, {
                                        text: message.title,
                                        style: { fontWeight: '600' },
                                      })
                                    : null,
                                  h(MText, {
                                    text: message.message,
                                    tone: message.title ? 'muted' : 'text',
                                  }),
                                ],
                              },
                            ),
                          ],
                        ),
                        h(MButton, {
                          col: 2,
                          size: 'sm',
                          variant: 'ghost',
                          icon: 'x',
                          width: 44,
                          verticalAlignment: 'top',
                          accessibilityLabel: props.bridge.props.closeLabel,
                          style: { paddingLeft: 0, paddingRight: 0 },
                          onClick: () => props.bridge.props.controller.dismiss(message.id),
                          onLoaded: (event: EventData) => {
                            focus?.dispose()
                            focus = observeCheckbox(event.object as View, (value) =>
                              host.pause('focus', value),
                            )
                          },
                          onUnloaded: () => {
                            focus?.dispose()
                            focus = undefined
                            host.pause('focus', false)
                          },
                        }),
                        props.bridge.countdown() && message.duration
                          ? h(MBox, {
                              col: 0,
                              colSpan: 3,
                              height: 3,
                              radius: 'full',
                              originX: 0,
                              verticalAlignment: 'bottom',
                              marginBottom: -8,
                              motionSurface: countdown,
                              backgroundColor: colors[tone],
                              accessible: false,
                              accessibilityHidden: true,
                              isUserInteractionEnabled: false,
                            })
                          : null,
                      ],
                    )
                  : null,
            },
          ),
        ],
      )
    }
  },
})

export const MToast = defineComponent({
  name: 'MToast',
  inheritAttrs: false,
  props: toastProps,
  setup(props) {
    useButtonAction()
    const layers = useLayerHost('MToast')
    const host = useToastHost(() => props.controller)
    const context = useMavisTheme()
    const { theme } = context
    const predict = useTouchPrediction()
    const appToast = useAppToastHost()
    const countdown = () =>
      props.countdown ?? (appToast?.controller === props.controller ? appToast.countdown : false)
    let remove: (() => void) | undefined
    const attach = () => {
      if (!remove)
        remove = layers.add({
          component: ToastLayer,
          props: { bridge: { host, theme, props, context, countdown, predict } },
          presented: ref(true),
          modal: false,
        })
    }
    const detach = () => {
      remove?.()
      remove = undefined
      host.deactivate()
    }
    attach()
    onActivated(attach)
    onDeactivated(detach)
    onBeforeUnmount(detach)
    return () => null
  },
})
