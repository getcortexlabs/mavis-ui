---
title: Switch
description: A themed on/off preference with a visible label, supporting text and a controlled boolean value on NativeScript-Vue and Web.
---

# Switch

`MSwitch` · A preference that takes effect when you turn it on or off.

::: info Next alpha
Available in `0.1.0-alpha.4`.
:::

<ComponentPreview component="switch" :height="650" />

## Usage

```vue
<script setup lang="ts">
import { ref } from 'vue'
const notifications = ref(true)
</script>

<template>
  <MSwitch
    v-model="notifications"
    label="Notifications"
    helperText="Updates from the people you follow."
  />
</template>
```

## API

| Prop                   | Type                         | Default              | Purpose                                         |
| ---------------------- | ---------------------------- | -------------------- | ----------------------------------------------- |
| `modelValue / v-model` | boolean                      | `false`              | Controlled on/off value.                        |
| `label`                | string                       | required             | Visible label and accessible name.              |
| `helperText`           | string                       | `''`                 | Optional explanation below the label.           |
| `disabled`             | boolean                      | `false`              | Prevents activation from the label and control. |
| `width`                | number, percentage or `auto` | `auto`               | Width of the complete row.                      |
| `grow / shrink`        | number                       | `0` / layout context | Space distribution in the parent layout.        |

`id` identifies the control. `accessibilityHidden` follows the [shared component contract](../guide/component-contract).

`update:modelValue` emits one boolean per user activation. External changes do not emit. Accept the requested value in your event handler, or use `v-model`; if the parent keeps its old value, the control returns to it. There is no extra `change` event, internal persistence or optimistic network state.

## Interaction and appearance

Activate the visible label or the control. The label and helper text wrap as available width or text size changes. Keep them as plain text; links and other controls belong outside the Switch. On the Web, Tab focuses the row and Space or Enter changes the value. Disabled switches cannot be activated or reached with Tab.

NativeScript uses the platform switch for its checked state, keyboard support, thumb gestures and system animation, with Mavis theme colors. The label has Jolt press feedback, released when disabled, unloaded or unmounted. Web uses a themed track and a thumb moved by Jolt: it settles with the theme's spring, stretches while it is held and can be dragged across the track; releasing past the middle requests the other value, and a rejected request returns the thumb. The keyboard focus ring is unchanged. Reduced-motion settings apply to Mavis feedback; native switch transitions follow the operating system. The controls share behavior and theme tokens, not identical platform geometry. Vertical drags do not toggle a preference. The native thumb retains the system's horizontal drag behavior; on iOS, start scrolling from the label or surrounding space, as the thumb can retain the gesture.

Use a Switch for a boolean setting. Use [Checkbox](./checkbox) for independent selections and indeterminate states.

## Full example

The same file runs in the NativeScript catalog and Web preview.

<details>
<summary>View source</summary>

<<< @/../examples/catalog/shared/demos/SwitchDemo.vue

</details>

## In context

[Profile](../showcase/profile) combines text fields and notification preferences. Save and Discard belong to that screen; leaving it resets the local demonstration.

## Desktop

On the desktop the switch is drawn with the colours of the theme, not the switch of the system, and a click or Space turns it on or off while the thumb slides along its track. Dragging the thumb does nothing. The Mac reads it as a switch that is on or off.

On Windows the host uses the `Toggle` automation pattern for state. [#489](https://github.com/getcortexlabs/mavis-ui/issues/489) tracks Narrator verification. On iOS, the disabled trait is applied separately from selection.
