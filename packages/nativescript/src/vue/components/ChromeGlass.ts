import { Application, Color, Utils, isIOS } from '@nativescript/core'
import { GlassContainer, GlassView } from '@rafaelaugusto/jolt/glass'
import { defineComponent, h, shallowRef, ref, registerElement, watchEffect } from 'nativescript-vue'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import type { ChromeMaterial } from '@getcortexlabs/mavis-core'

declare function UIAccessibilityIsReduceTransparencyEnabled(): boolean
declare function UIAccessibilityDarkerSystemColorsEnabled(): boolean
declare const UIAccessibilityReduceTransparencyStatusDidChangeNotification: string
declare const UIAccessibilityDarkerSystemColorsStatusDidChangeNotification: string

// A bar inside a vertical flex layout receives AT_MOST for its auto height.
class ChromeMaterialView extends GlassView {
  override onMeasure(widthSpec: number, heightSpec: number) {
    const layout = Utils.layout
    const autoHeight =
      this.effectiveHeight < 0 && layout.getMeasureSpecMode(heightSpec) === layout.AT_MOST
    super.onMeasure(
      widthSpec,
      autoHeight ? layout.makeMeasureSpec(0, layout.UNSPECIFIED) : heightSpec,
    )
  }
}
registerElement('MavisGlassView', () => ChromeMaterialView, { viewFlags: 4 })
registerElement('MavisGlassContainer', () => GlassContainer, { viewFlags: 4 })

export function useChromeGlass(material: () => ChromeMaterial | undefined) {
  const { theme } = useMavisTheme()
  const transparent = ref(false)
  watchEffect((cleanup) => {
    if (!isIOS || (material() ?? theme.value.chromeMaterial) !== 'glass') return
    const sync = () => {
      transparent.value =
        !UIAccessibilityIsReduceTransparencyEnabled() && !UIAccessibilityDarkerSystemColorsEnabled()
    }
    sync()
    const observers = [
      UIAccessibilityReduceTransparencyStatusDidChangeNotification,
      UIAccessibilityDarkerSystemColorsStatusDidChangeNotification,
    ].map((name) => Application.ios.addNotificationObserver(name, sync))
    cleanup(() => {
      Application.ios.removeNotificationObserver(
        observers[0],
        UIAccessibilityReduceTransparencyStatusDidChangeNotification,
      )
      Application.ios.removeNotificationObserver(
        observers[1],
        UIAccessibilityDarkerSystemColorsStatusDidChangeNotification,
      )
    })
  })
  return () => isIOS && transparent.value && (material() ?? theme.value.chromeMaterial) === 'glass'
}

export const ChromeGlass = defineComponent({
  name: 'MNativeChromeGlass',
  props: { capsule: Boolean },
  setup(props, { slots }) {
    const { theme } = useMavisTheme()
    const view = shallowRef<GlassView>()
    watchEffect(() => {
      if (view.value?.ios)
        view.value.ios.overrideUserInterfaceStyle = theme.value.appearance === 'dark' ? 2 : 1
    })
    return () =>
      h(
        'MavisGlassView',
        {
          glassTint: new Color(
            (new Color(theme.value.colors.surface).argb & 0xffffff) | 0x64000000,
          ),
          rows: 'auto',
          glassStyle: 'regular',
          glassRadius: props.capsule ? 'capsule' : 0,
          glassFallback: 'blur',
          iosOverflowSafeArea: false,
          onLoaded: ({ object }: { object: GlassView }) => {
            view.value = object
          },
          onUnloaded: () => {
            view.value = undefined
          },
        },
        slots.default?.(),
      )
  },
})
