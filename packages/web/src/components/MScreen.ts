import { useScrollMotion } from '../scroll-motion.js'
import { useAppToastHost } from '@getcortexlabs/mavis-core/vue'
import { defineAsyncComponent } from 'vue'
import { fontFamily } from '@getcortexlabs/mavis-core'
import { defineComponent, h, mergeProps, provide } from 'vue'
import {
  screenProps,
  keyboardViewportOwner,
  useMavisTheme,
  layoutDirection,
  viewAttrs,
} from '@getcortexlabs/mavis-core/vue'
import { webAttrs } from '../style.js'
import { useScreenViewport } from '../screen-viewport.js'
import { useMotionRegion } from '../motion-region.js'

const MToast = /* @__PURE__ */ defineAsyncComponent(() =>
  import('./MToast.js').then((module) => module.MToast),
)

export const MScreen = defineComponent({
  name: 'MScreen',
  inheritAttrs: false,
  props: screenProps,
  setup(props, { attrs, slots }) {
    const region = useMotionRegion(() => props.motionRegion)
    const { theme } = useMavisTheme()
    const appToast = useAppToastHost()
    provide(keyboardViewportOwner, () => props.scroll)
    const element = useScreenViewport(() => props.scroll)
    useScrollMotion(
      element,
      () => props.motionScroll,
      () => props.scroll,
    )
    provide(layoutDirection, 'column')
    // Browsers already move focus away on a tap outside the editor; a drag keeps the keyboard.
    const releaseKeyboard = (event: TouchEvent) => {
      if (!props.dismissKeyboard || !props.scroll) return
      const screen = element.value
      const active = document.activeElement
      if (!(active instanceof HTMLElement) || !screen || active === screen) return
      if (!screen.contains(active) || active.contains(event.target as Node)) return
      const editor =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active.isContentEditable
      if (editor) active.blur()
    }
    return () => {
      const screen = h(
        'main',
        mergeProps(
          {
            ref: element,
            class: 'm-screen',
            tabindex: props.scroll ? 0 : -1,
            onTouchmovePassive: releaseKeyboard,
            style: {
              fontFamily: fontFamily(theme.value.typography.body.fontFamily, 'web'),
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
              minHeight: props.scroll ? 'var(--m-viewport-height, 100dvh)' : '100dvh',
              height: props.scroll ? 'var(--m-viewport-height, 100dvh)' : undefined,
              overflowX: props.scroll && props.scrollAxis === 'x' ? 'auto' : undefined,
              overflowY: props.scroll ? (props.scrollAxis === 'x' ? 'hidden' : 'auto') : undefined,
              backgroundColor: theme.value.colors.background,
              color: theme.value.colors.text,
              '--m-focus': theme.value.colors.primary,
              colorScheme: theme.value.appearance,
            },
          },
          webAttrs({ ...attrs, ...viewAttrs(props) }),
          slots.overlay ? {} : region,
        ),
        [
          slots.default?.(),
          appToast?.requested.value
            ? h(MToast, { controller: appToast.controller, closeLabel: appToast.closeLabel })
            : null,
        ],
      )
      return slots.overlay
        ? h(
            'div',
            mergeProps(
              { class: 'm-screen-frame', style: { position: 'relative', overflow: 'clip' } },
              region,
            ),
            [
              screen,
              h(
                'div',
                {
                  class: 'm-screen-overlay',
                  style: { position: 'absolute', inset: 0, display: 'grid', pointerEvents: 'none' },
                },
                slots.overlay(),
              ),
            ],
          )
        : screen
    }
  },
})
