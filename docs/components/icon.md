---
title: Icon
description: Mavis icons from the bundled Lucide font. One consistent set on NativeScript and Vue Web, with sizes, theme tones and accessible labels.
---

# Icon

`m-icon` · A symbol from the Lucide set that follows the theme. Renders the bundled icon font on iOS, Android and the Web.

<ComponentPreview component="icon" :height="460" />

## Usage

```vue
<m-row gap="sm" align="center">
  <m-icon name="search" tone="muted" />
  <m-text>Search</m-text>
</m-row>
<m-icon name="circle-check" tone="success" label="Done" />
```

Register the components through the [alpha installation guide](../guide/foundation). The API remains experimental.

## Install the font

NativeScript loads custom fonts from the app's `fonts` folder. Copy the bundled file once (use `src/fonts/` when `appPath` is `src`):

```sh
cp node_modules/@getcortexlabs/mavis/fonts/lucide.ttf app/fonts/
```

Webpack apps can copy it at build time instead, as the catalog does:

```js
webpack.Utils.addCopyRule({
  from: 'lucide.ttf',
  to: 'fonts',
  context: 'node_modules/@getcortexlabs/mavis/fonts',
})
```

The Web stylesheet declares the `@font-face` and loads `lucide.woff2` from the package; importing `@getcortexlabs/mavis-web/style.css` is enough.

## API

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `name` | `IconName` | required | Lucide icon name, such as `search` or `circle-check`. Unknown names throw `RangeError`. |
| `size` | sm \| md \| lg \| number | `md` | 16, 20 or 24 points, or any positive number. |
| `tone` | palette color | `text` | Theme color, such as `primary`, `muted` or `danger`. |
| `label` | string | none | Accessible name. Without it the icon is decorative and hidden from assistive technology. |
| `id` | string | none | Identifies the rendered icon. |
| `systemName` | string | none | iOS SF Symbol artwork; `name` stays the portable fallback. |
| `motionSurface` | `MotionSurface` | none | Experimental surface for `symbolEffect()`. |
| `replace` | boolean | `false` | With a `motionSurface`, a change of `name` or iOS `systemName` plays Jolt's symbol replacement. Can change while mounted. |

`class`, `style` and undeclared attributes apply to the rendered glyph. No default slot is consumed. The `IconName` type from `@getcortexlabs/mavis-core` lists the 1998 canonical names of Lucide 1.65.0; aliases are not included. Browse the set at [lucide.dev/icons](https://lucide.dev/icons/).

## Accessibility and alignment

Icons are decorative by default: screen readers skip them, so pair them with text that carries the meaning. Give `label` only to icons that stand alone, such as a status mark; it becomes the image name on both platforms. Icons keep their size in rows (`shrink` is 0) and center vertically next to text. [Button](./button) takes `icon` and `trailingIcon`, and an icon-only button needs `accessibilityLabel`; [Input](./input) draws `icon` and `trailingIcon` inside the editor box. Both use the bundled font and the same names.

## Replacement

With `replace` and a `motionSurface`, a change of `name` plays a symbol replacement instead of an instant swap: a decorative layer on Web, the SF Symbol content transition for `systemName` on iOS, an immediate swap on Android and for glyphs. The name and `label` are yours and change at once; the artwork always ends on the current name, after rapid changes, cancellation and reduced motion. See [icon replacement](../guide/platform-motion#icon-replacement) and the <a href="/playground/#/showcase/glyph?lang=en">Glyph</a> showcase.

Glyph toggles notifications, rings the bell and changes the Like button. The screen owns the accessible name and button state. Changing `replace` affects the next artwork swap on the mounted icon.

**iPhone 17 Pro simulator, iOS 26.2.** The catalog probe activates the native controls. The bell uses an SF Symbol.

<video controls playsinline preload="metadata" aria-label="iPhone 17 Pro simulator, iOS 26.2" style="width:100%;max-width:390px" src="/media/gradient-glyph-ios-en.mp4#t=9.6"></video>

**Android API 36 emulator.** The catalog probe activates native controls. The Lucide glyph swaps immediately and the Like button reflects the action.

<video controls playsinline preload="metadata" aria-label="Android API 36 emulator" style="width:100%;max-width:390px" src="/media/gradient-glyph-android-en.mp4#t=9.7"></video>

**Chromium.** Mouse clicks change the glyph and activate the effect on its decorative layer.

<video controls playsinline preload="metadata" aria-label="Chromium" style="width:100%;max-width:390px" src="/media/gradient-glyph-web-en.mp4#t=9.0"></video>

## Bundle and license

The native package ships `fonts/lucide.ttf` (0.97 MB) and the Web package `src/fonts/lucide.woff2` (309 KB), both with the full set and the ISC license next to them. Subsetting to the icons an app uses is future work.

## Full example

This file also runs in the NativeScript catalog and the Web preview.

<details>
<summary>View source</summary>

<<< @/../examples/catalog/shared/demos/IconDemo.vue

</details>

## In context

[See the components in a complete vehicle controls screen](../showcase/vehicle).


Experimental image, icon, Sheet and Dialog integrations are described in [Images and physics](../guide/platform-motion). They require Jolt RC.11 and are included in Mavis alpha.8.
