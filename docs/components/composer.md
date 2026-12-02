---
title: Composer
---

# Composer

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="composer" :height="1000" />

```vue
<MComposer
  v-model="draft"
  v-model:attachments="attachments"
  label="Your message"
  @attach="chooseFiles"
  @submit="send"
/>
```

| Prop                                                                | Type                          | Default                 | Contract                                              |
| ------------------------------------------------------------------- | ----------------------------- | ----------------------- | ----------------------------------------------------- |
| `modelValue / attachments`                                          | string / ComposerAttachment[] | empty / []              | Controlled draft and unique attachment ids/names.     |
| `label / placeholder / error`                                       | string                        | —                       | Editor name, hint and validation message.             |
| `rows / maxLength`                                                  | number                        | 2 / unlimited           | Initial editor lines and optional character limit.    |
| `counter / counterLabel`                                            | boolean / string              | false / characters left | Opt-in count of the characters left before maxLength. |
| `loading / disabled / readonly`                                     | boolean                       | false                   | Explicit editing and submission states.               |
| `followKeyboard / keyboardOffset / shortcut`                        | boolean / number / boolean    | false / 0 / true        | Overlay keyboard following and Web Ctrl/Cmd+Enter.    |
| `attachable / attachLabel / removeLabel / sendLabel / sendingLabel` | boolean / string              | true / English labels   | Attachment affordance and translatable controls.      |

A controlled multiline editor with removable attachment names. The application chooses files, sends messages and clears the draft after success; the component never uploads or clears it automatically. The submit event receives { text, attachments }. Ctrl/Cmd+Enter submits on Web while Enter keeps its newline and IME composition is preserved. loading locks editing and actions. followKeyboard is opt-in for a dedicated overlay; leave it off inside a resizing Screen or Sheet to avoid duplicate adjustments. Web keyboard geometry is estimated; native timing is supplied by Jolt. Slots: default for supporting content. focus()/blur() target the editor.

A resizing Web Screen and a Sheet own keyboard placement for their contents. An overlay Composer outside these containers can opt into Jolt keyboard following. A cached or detached Composer releases its follower. On Android, when a docked keyboard leaves very little space in a sheet, the heading scrolls with the form so the focused editor stays in view.

Motion stays decoration and follows reduced motion. The send button lifts when the draft becomes sendable, and shakes on Web when Ctrl/Cmd+Enter has nothing to send; focus stays in the editor. A ring spreads behind the button when a message is sent, without moving the button. Attachments pop in and leave through the row. With `counter` and `maxLength`, the count turns to a warning tone and bumps in the last tenth, and shakes when the limit is reached. Its accessible name joins the number and `counterLabel`.

On iPad, a standalone Composer with `followKeyboard` stays at rest when the keyboard floats. It follows the keyboard again when it docks at the bottom.

## Editing in a sheet

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-keyboard-ios-en.mp4"></video>

iPhone Simulator. The on-screen keyboard edits the draft. Closing and reopening the sheet preserves it.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-keyboard-android-en.mp4"></video>

Android emulator. Gboard edits the sheet draft. The text survives keyboard dismissal and reopening the sheet.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-keyboard-web-en.mp4"></video>

Desktop Chromium. Keyboard input updates the controlled draft, which remains available when the sheet reopens.

<<< @/../examples/catalog/shared/demos/ComposerDemo.vue

## Desktop

On the desktop Command-Return on the Mac and Control-Enter on Windows send the message while anything in the composer has the keyboard. There is no software keyboard to follow, so `followKeyboard` and `keyboardOffset` have no effect; see [Desktop components](../guide/desktop-components#mcomposer).
