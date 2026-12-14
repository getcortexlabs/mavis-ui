---
title: GradientBackground
---

# GradientBackground

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="gradient-background" :height="1000" />

```vue
<MGradientBackground :colors="colors" :active="playing">
  <MText text="Make room for something good." />
</MGradientBackground>
```

| Prop                | Type              | Default                   | Contract                                            |
| ------------------- | ----------------- | ------------------------- | --------------------------------------------------- |
| `colors`            | readonly string[] | #9C5270, #51847B, #D5AD6C | 2–8 six-digit HEX colors.                           |
| `angle`             | number            | 130                       | Linear gradient angle in degrees.                   |
| `active / animated` | boolean           | false / true              | Opt-in continuous rotation and palette transitions. |
| `duration`          | number            | 12000                     | 1000–120000ms per half turn.                        |
| `height / radius`   | number / token    | 280 / lg                  | 40–1600px/DIP and shared corner token.              |

Static by default, including SSR. Setting active starts Jolt angle motion. Palette changes animate without remounting slot content. Offer a visible play/pause control when enabling continuous motion. Reduced motion, hidden Web documents and unloaded/deactivated native views stop decoration. Web also pauses outside the viewport. Content remains interactive; choose foreground colors with adequate contrast across every palette.

<<< @/../examples/catalog/shared/demos/GradientBackgroundDemo.vue

On Web and NativeScript, an active gradient binds its angle to a repeating motion value. A full turn takes twice `duration`. Updating the palette during a turn preserves the angle already reached.

In a scrolling NativeScript column, the wrapper keeps the gradient’s requested height. [Watch it resize on iOS and Android](../guide/layout#effect-heights).

## Desktop

The box paints a native linear gradient; with `active`, a timer turns its angle ten times a second until `active` turns off, motion is reduced or the box is removed. While the window is minimized or covered on the Mac, or hidden on Windows, the angle holds and turns on from there once it shows. See [Desktop components](../guide/desktop-components#mgradientbackground).
