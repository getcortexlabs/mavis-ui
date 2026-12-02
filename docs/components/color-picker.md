---
title: ColorPicker
---

# ColorPicker

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="color-picker" :height="1100" />

```vue
<MColorPicker v-model="color" label="Signature color" alpha />
```

| Prop                                                                                                   | Type              | Default      | Contract                                                          |
| ------------------------------------------------------------------------------------------------------ | ----------------- | ------------ | ----------------------------------------------------------------- |
| `modelValue`                                                                                           | string            | #9C5270      | HEX or RGB(A) input; updates emit uppercase #RRGGBB or #RRGGBBAA. |
| `alpha / animated`                                                                                     | boolean           | false / true | Alpha channel and optional Jolt preview transition.               |
| `palette`                                                                                              | readonly string[] | six colors   | Valid HEX/RGB colors presented as selectable buttons.             |
| `disabled / readonly`                                                                                  | boolean           | false        | Prevent changes through every input and palette action.           |
| `colorLabel / hueLabel / saturationLabel / brightnessLabel / alphaLabel / paletteLabel / invalidLabel` | string            | English      | Labels and validation text can be localized.                      |

Invalid editor drafts stay visible without changing the model. Sliders operate on HSV and opacity; a remembered hue allows choosing a hue while saturation is zero. The large preview animates an opaque decorative gradient; the canonical color retains its alpha. Colors are not inferred from arbitrary CSS variables.

The preview shows an `Aa` sample and the color code in near-black or white, whichever reads better over both gradient stops, and the gradient's angle follows the hue as you drag it. Choosing a palette color gives the preview a small bump and pops the chosen swatch's dot. The preview stays hidden from assistive technology; with `animated` off or reduced motion it simply changes.

<video controls playsinline preload="none" aria-label="Chromium · ColorPicker palette" src="/media/color-picker-outline-web.mp4" style="width:100%;border-radius:16px"></video>

Chromium, mouse input. Selecting a palette color changes the button background. The swatch keeps its one-pixel border from the active theme.

<<< @/../examples/catalog/shared/demos/ColorPickerDemo.vue

## Desktop

On the desktop each channel is a track that follows a drag and the arrow keys, with Page Up and Page Down for steps of ten and Home and End for the ends. The preview changes at once, so `animated` has no effect there; see [Desktop components](../guide/desktop-components#mcolorpicker).
