---
title: NotificationCenter
---

# NotificationCenter

::: info RC.12.1
Included in RC.12.1 for Vue + Vite, Nuxt and NativeScript.
:::

<ComponentPreview component="notification-center" :height="1100" />

```vue
<MNotificationCenter
  v-model="notifications"
  v-model:filter="filter"
  label="Inbox"
  @action="openNotification"
/>
```

| Prop                  | Type                         | Default             | Contract                                                                                            |
| --------------------- | ---------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| `modelValue`          | readonly MavisNotification[] | required            | Unique id/title, optional description/group/time/read/disabled/dismissible/actionLabel. Up to 1000. |
| `filter`              | all \| unread                | all                 | Controlled filter; hidden notifications remain in the model.                                        |
| `animated / disabled` | boolean                      | true / false        | Jolt collection layout and editing lock.                                                            |
| `label / id`          | string                       | required / optional | Accessible component name and optional stable ID.                                                   |

Grouped messages, unread count, read/unread, mark-all-read, dismissal and an application action share one controlled model. Unknown metadata is preserved. Disabled entries are untouched; dismissible=false prevents removal. When an action removes the focused message, focus returns to the filter. Titles, descriptions and optional time strings are text, never HTML. All toolbar/action labels are localizable. The app owns transport, authorization, persistence and action handling; this component does not request OS push permissions, subscribe to a service or fetch notifications.

To populate the inbox from mobile push events, see [Push notifications with Notti](../guide/push-notifications).

`update:modelValue` → `MavisNotification[]`; `update:filter` → `all | unread`; `action` → notification ID.

A bell beside the title swings when the unread count rises, and the count pill bumps. New messages arrive from above, dismissed ones slide out while the rest close the gap, and each unread message carries a dot that pops in and, after Mark all as read, goes out one after another. The count is read as text; the bell and dots are decoration.

Motion uses Jolt and respects reduced motion. Use `:animated="false"` for static presentation.

<<< @/../examples/catalog/shared/demos/NotificationCenterDemo.vue

## Desktop

On the Mac and on Windows the list, groups, filters and actions work through native buttons, and the keyboard moves to the Unread filter when the pressed control disappears. `animated` is accepted and has no effect, because region motion has no desktop driver yet. See [Desktop components](../guide/desktop-components#mnotificationcenter).
