---
title: Marquee
---

# Marquee

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="marquee" :height="1100" />

```vue
<MMarquee :items="reminders" label="Small reminders" v-model:paused="paused" :speed="35" />
```

| Prop                     | Type                   | Default       | Contract                                                            |
| ------------------------ | ---------------------- | ------------- | ------------------------------------------------------------------- |
| `items`                  | readonly MarqueeItem[] | required      | Unique id, label and optional image; content is noninteractive.     |
| `autoplay / paused`      | boolean                | false / false | Autoplay is opt-in. paused can be controlled with v-model:paused.   |
| `speed / direction`      | number / left \| right | 35 / left     | Pixels/DIPs per second, in (0,500].                                 |
| `itemWidth / gap`        | number                 | 180 / 16      | Fixed item width >=80 and nonnegative spacing.                      |
| `playLabel / pauseLabel` | string                 | English       | Always-visible motion control labels.                               |
| `fade`                   | boolean                | true          | Web: softens both edges while the strip moves. No effect on native. |

Jolt owns linear playback and pause/resume. Decorative repeated copies are hidden from accessibility. Motion starts only on request; reduced motion always produces a static wrapping list. Web pauses on hover/focus, page hiding and leaving the viewport; native pauses on application suspension and unload. KeepAlive/disposal releases observers and playback. No links or interactive slots are duplicated.

While the strip moves on Web, both edges fade softly into the background with a CSS mask, so items glide in and out instead of being cut; a still or reduced-motion list has no mask. Set `fade` to `false` to keep hard edges. NativeScript keeps hard edges. The play/pause control shows a matching glyph that pops when it switches; its accessible name is still the label.

<<< @/../examples/catalog/shared/demos/MarqueeDemo.vue

The strip repeats as one continuous linear playback. Its play and pause controls apply to the whole strip, including subsequent passes.

## Desktop

The strip moves through the Jolt desktop drivers inside a clipped row, holds still while the pointer is over it and stays a still wrapping list under reduced motion. The strip also stops while the window is minimized or covered on the Mac, or hidden on Windows, and goes on from where it was. The edges stay hard (`fade` has no effect) and Windows does not clip yet, so there the moving strip can be drawn past the edges of its row. See [Desktop components](../guide/desktop-components#mmarquee).
