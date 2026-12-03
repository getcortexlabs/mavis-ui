---
title: AnimatedText
---

# AnimatedText

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="animated-text" :height="1000" />

```vue
<MAnimatedText :text="headline" by="word" :replayKey="take" variant="display" />
```

| Prop                            | Type                                 | Default                    | Contract                                                                                                 |
| ------------------------------- | ------------------------------------ | -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `text / variant / tone`         | string / typography / palette        | required / title / default | Canonical text and shared typography.                                                                    |
| `by`                            | word or letter                       | word                       | Animation segmentation.                                                                                  |
| `duration / stagger / distance` | number                               | 650 / 35 / 16              | Milliseconds and vertical px/DIP; positive duration, nonnegative stagger.                                |
| `animated / appear / replayKey` | boolean / boolean / string or number | true / true / 0            | Enable playback, entrance on attach and explicit replay.                                                 |
| `delay / settle`                | number / boolean                     | 0 / false                  | Milliseconds before the entrance, to chain lines; settle lifts the line softly once its last word lands. |
| `gradient`                      | `MotionTextGradientOptions`          | none                       | Opt-in gradient clipped to the letters, 2–8 colors; a `sheen` sweeps once after the entrance.            |

Jolt owns word/letter entrance and replacement playback. Text is explicit, not rich slotted markup. The server renders readable canonical text; animation starts only after the renderer is ready. Updating text or replayKey replays the effect; replay() does the same. animated=false stops playback. Reduced motion follows the runtime policy. There is no automatic phrase timer or endless animation.

`delay` holds the entrance so a second line can follow the first, as in the demo's caption. With `settle`, the line gives a soft lift once its last word or letter is in place; the lift is decoration, plays only after a completed entrance and stays still under reduced motion. `settle` wraps the text in a box, so app attributes still land on the text itself.

With `gradient`, the entrance owns the letters while it runs; the gradient takes over when it lands, sweeps an optional `sheen` once and stays as a static fill. It is released before a replay, so the two never paint the same glyphs, and it follows font and theme changes. With `animated=false` or reduced motion the static gradient appears without a sweep. The text stays one plain node with one accessible name; forced colors on Web keep ordinary text. See [text gradient and sheen](../guide/platform-motion#text-gradient-and-sheen).

<<< @/../examples/catalog/shared/demos/AnimatedTextDemo.vue

## Desktop

On the Mac and on Windows each word, or each letter with `by="letter"`, is a native label that rises and fades into place through the Jolt desktop drivers, and the line is read as one name. Reduced motion, `animated=false` or text longer than 256 characters shows one still label. `settle` lifts the line around its centre once the last word lands. `gradient` is accepted and has no effect: the hosts have no fill clipped to glyphs. See [Desktop components](../guide/desktop-components#manimatedtext).
