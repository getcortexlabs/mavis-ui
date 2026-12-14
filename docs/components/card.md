---
title: Card
description: 'Card in Mavis UI. A themed surface for related content.'
---

# Card

`m-card` · A themed surface for related content.

<ComponentPreview component="card" :height="320" />

## Usage

```vue
<m-card gap="md">
  <m-text variant="heading">Your space</m-text>
  <m-text tone="muted">Content that belongs together.</m-text>
</m-card>
```

## API

| Prop                 | Type           | Default | Purpose                                                                |
| -------------------- | -------------- | ------- | ---------------------------------------------------------------------- |
| `gap`                | token / number | `none`  | Space between children.                                                |
| `padding`            | token / number | `lg`    | Internal spacing.                                                      |
| `radius`             | token / number | `lg`    | Surface corners.                                                       |
| `interactive`        | boolean        | `false` | Makes the entire surface an action.                                    |
| `disabled`           | boolean        | `false` | Disables an interactive card.                                          |
| `accessibilityLabel` | string         | `—`     | Accessible name of the action, or of a card that only shows something. |

Children are arranged vertically. Surface and border colors come from the theme. Enable `interactive` for a single action across the whole area, with press feedback. On the Web, the card receives focus and responds to Enter and Space. `@click` has no payload and is not emitted while `disabled` is active. Provide `accessibilityLabel` to describe the action. An interactive card may contain buttons or inputs: each child owns its action, and `disabled` blocks only the card action. Keep linked cards (`href`) free of nested controls.

A card with an `accessibilityLabel` and no action, such as a tile showing a number and its caption, is read as one element with that label: its content is hidden from assistive technology, so leave the label off a card that holds controls. On NativeScript an explicit `accessible` attribute decides instead, and on the Web an explicit `role`. It also accepts the composition props below.

### Composition props

`padding`, `paddingX`, `paddingY`, `radius`, `grow`, `shrink`, `width`, `height` and `backgroundColor` are also accepted. `paddingX` and `paddingY` override their respective sides. Row, Column and Box start without padding; Card starts at `lg`. `grow` defaults to 0; `shrink` follows the parent context.

## Full example

This file also runs in the NativeScript catalog and the Web preview.

<details>
<summary>View source</summary>

<<< @/../examples/catalog/shared/demos/CardDemo.vue

</details>

## In context

[See the components in a complete vehicle controls screen](../showcase/vehicle).

[Accessible names, focus and screen-reader checks](../guide/accessibility).

## Customization

The theme provides component defaults and Web CSS custom properties. See [Typography and customization](../guide/typography) for tokens, supported overrides and precedence.

`elevation="none | sm | md | lg"` selects the shadow; without the prop, it uses `components.card.elevation`. The Mavis default is `none`.

Alpha.4 adds experimental `motionSurface` for continuous values, spring followers and drag/snap composed with press. [Read the motion contract](../guide/motion).

On an interactive Web card, bind `:aria-pressed="selected"` to expose a toggle choice on the focusable button. Pair it with `accessibilityLabel` to give each choice a stable name.

## Motion

A plain card stays still. An interactive card (or one with `href`) answers the pointer on Web: a soft glare in the primary color follows the cursor, and the surface rises one elevation step on hover and on keyboard focus. Pressing sinks it with the shared press spring on both renderers; on touch screens that is the whole effect. The glare and the lifted shadow are decorative layers added on the first hover, so content, roles and an application `motionSurface` keep their own transforms. Forced colors hide them and reduced motion settles the press immediately.

**In the next release**, the light appears on first contact and Jolt loads pointer tracking on hover. The decorative layer uses the control's local coordinates. Leaving or unmounting releases the binding. Reduced motion or an unavailable module leaves the highlight at its initial position.

**Chromium on macOS, in English.** The light follows the mouse on buttons and the interactive card. Pressing and leaving change the card shadow.

<video controls playsinline preload="none" aria-label="Pointer light in Chromium" src="/media/pointer-light-chromium-en.mp4" style="width:100%;max-width:390px;border-radius:16px"></video>

## Navigation

Set `href` to render a single Web anchor. `navigate`, `target` and `rel` follow the [Link contract](./link), including RouterLink/NuxtLink custom slots, modified clicks and native host routing. `error` reports rejected navigation. A linked card must not contain other controls.

A link card can provide a labelled `sharedTag` for [navigation back to a virtualized photo](./image-viewer#returning-to-a-virtualized-photo-collection). On Web the shared transition owns the tagged card’s transform during activation.
