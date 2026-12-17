---
title: Button
description: "Button in Mavis UI. Actions with variants, sizes and interaction states."
---

# Button

Alpha.8 adds `loadingIndicator="none|dots|bars|ring"` (default `none`) and the opt-in `reorderHandle` prop for a plain-text collection handle. See [visual motion and collections](../guide/visual-motion) for the Jolt RC.11 requirement and platform limits. These additions are included in alpha.8.

`m-button` · Actions with variants, sizes and interaction states.

<ComponentPreview component="button" :height="420" />

## Usage

```vue
<m-button variant="primary" @click="save">Save</m-button>
```

Values and handlers in this snippet belong to your component. The full example below includes their setup.

## API

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `variant` | primary / secondary / ghost | `primary` | Button appearance. |
| `size` | sm / md / lg | `md` | Minimum height, font and padding. |
| `disabled` | boolean | `false` | Prevents activation. |
| `loading` | boolean | `false` | Prevents activation and shows loadingText. |
| `loadingText` | string | `Loading…` | Text shown while loading. |
| `text` | string | `—` | Alternative to slot text. |
| `type` | button / submit / reset | `button` | Web only: HTML button action. |
| `name / value / form` | string | unset | Web only: submitter name/value and owning form ID. |
| `icon / trailingIcon` | `IconName` | `—` | Lucide icon before or after the text, sized with the button. An icon-only button requires `accessibilityLabel`; otherwise rendering throws `RangeError`. |
| `grow / shrink` | number | `0 / context` | Space distribution within the parent layout. |

Icons render from the bundled Lucide font at 16, 20 or 24 points for `sm`, `md` and `lg`, inherit the label color and never join the accessible name. `click` has no payload and is not emitted while `disabled` or `loading` is active. The slot accepts plain or interpolated text. Pass `accessibilityLabel` when the accessible name differs from the visible text. NativeScript uses Jolt for press feedback; Web renders a keyboard-accessible `button` with visible focus.

## HTML forms (Web)

Use `type="submit"` and handle the form's `@submit.prevent` to receive validated click and Enter submissions. `name` and `value` identify the submitter; `form` can target a form elsewhere in the document. Keep a single save handler on the form instead of also saving in the button's `@click`.

Disabled buttons cannot activate. Loading buttons retain keyboard focus, announce their busy state and cancel both submit and reset defaults. The default `type="button"` never submits a form. With `type="reset"`, handle the form's `@reset.prevent` to reset controlled models; see the [Input form example](./input#html-forms-web). NativeScript keeps its ordinary action behavior and ignores the HTML-only props.

## Full example

This file also runs in the NativeScript catalog and the Web preview.

<details>
<summary>View source</summary>

<<< @/../examples/catalog/shared/demos/ButtonDemo.vue

</details>

## In context

[See the components in a complete vehicle controls screen](../showcase/vehicle).

See [Layout and text](../guide/layout) for flexible sizing, large text and RTL direction.

[Accessible names, focus and screen-reader checks](../guide/accessibility).

## Customization

The theme provides component defaults and Web CSS custom properties. See [Typography and customization](../guide/typography) for tokens, supported overrides and precedence.

Alpha.4 adds experimental `motionSurface` on Button. [Read the shared animation and lifecycle contract](../guide/motion).

## Motion and feedback

On the Web, width animation loads on demand. Changing `loadingText` mid-transition starts from the visible width. If the download fails, the button returns to automatic width with the current label. On NativeScript, the icon and button share a press observer that detaches when the control unloads.

- **Pointer light (Web).** Where a pointer can hover, a soft light follows the cursor across the button and the icon leans its own way: arrows travel where they point, `plus` and `settings` turn, other icons swell. Pressing carries the gesture further. The light lives on its own decorative layer, created on the first hover, so the button's markup, name and your own `motionSurface` are untouched. Forced colors hide it.
- **Touch (NativeScript).** There is no hover, so composed buttons (slots, a loading indicator, or Android icons) move their icons on press. Plain iOS buttons keep the system's text rendering.
- **Loading hand-over (Web).** When `loading` changes, the old label leaves while the new one arrives and the width eases to its new size, in both directions. Keyboard focus stays on the button.
- **Outcome.** To show how an action went, give the button an outcome surface and play it when the work settles. A confirmation pops, a refusal shakes; both compose with press and add a light/medium haptic where the device supports it.

**In Mavis RC.25**, the light appears on first contact and Jolt loads pointer tracking on hover. The decorative layer uses the control's local coordinates. Leaving or unmounting releases the binding. Reduced motion or an unavailable module leaves the highlight at its initial position.

**Chromium on macOS, in English.** The light follows the mouse on buttons and the interactive card. Pressing and leaving change the card shadow.

<video controls playsinline preload="none" aria-label="Pointer light in Chromium" src="/media/pointer-light-chromium-en.mp4" style="width:100%;max-width:390px;border-radius:16px"></video>

```vue
<script setup lang="ts">
import { useActionOutcome } from '@getcortexlabs/mavis/vue' // Web: @getcortexlabs/mavis-web
const outcome = useActionOutcome()
async function apply() {
  try {
    await redeem()
    outcome.confirm()
  } catch {
    outcome.refuse()
  }
}
</script>

<template>
  <m-button :motionSurface="outcome.surface" @click="apply">Apply coupon</m-button>
</template>
```

`confirm()` and `refuse()` return `false` while the button is not presented. Use `useActionOutcome({ haptic: false })` to stay silent. Reduced motion settles every transform immediately on both renderers.

## Leading and trailing content

The `leading` and `trailing` slots accept decorative content such as a brand mark, icon or badge. A supplied slot takes precedence over its side's icon prop. The default slot remains the text label, with `text` taking precedence. Loading replaces only the label with `loadingText`; adornments stay mounted to avoid unexpected width changes.

```vue
<m-button @click="continueWithStudio">
  Continue with Studio
  <template #leading><m-icon name="sparkles" /></template>
  <template #trailing><m-badge text="New" tone="accent" /></template>
</m-button>
```

Adornments are excluded from the accessible name and do not receive interaction. Put meaningful badge information in the label or `accessibilityLabel`. Do not nest controls, links, editors or interaction handlers; recognized controls are rejected. Custom components must also render decorative content only. Use Mavis primitives or platform-supported images; browser SVG/HTML does not automatically become native content.

NativeScript buttons with these slots use a layout surface with one accessible action and Jolt feedback. The label follows system text size. Content wraps onto another line when a narrow button or larger text cannot fit its adornments beside the label. Web retains its HTML `button`, form behavior and Enter/Space activation. [Morrow](../showcase/morrow) demonstrates one brand mark composed from the same primitives on both platforms.

## Navigation

Set `href` to render a single Web anchor. `navigate`, `target` and `rel` follow the [Link contract](./link), including RouterLink/NuxtLink custom slots, modified clicks and native host routing. `error` reports rejected navigation. A linked card must not contain other controls.
