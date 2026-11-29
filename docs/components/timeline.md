---
title: Timeline
---

# Timeline

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="timeline" :height="1000" />

```vue
<MTimeline
  :items="activity"
  label="Project activity"
><template #default="{ item }"><MText :text="item.description" /></template></MTimeline>
```

| Prop                 | Type                             | Default                    | Description                                                               |
| -------------------- | -------------------------------- | -------------------------- | ------------------------------------------------------------------------- |
| `items`              | `readonly TimelineItem[]`        | required                   | Stable key, title, optional description, formatted time, icon and status. |
| `statusLabels`       | `Record<TimelineStatus, string>` | English labels             | complete, current, upcoming and error; status is readable without color.  |
| `label / emptyLabel` | `string`                         | required / No activity yet | Accessible list name and empty-state copy.                                |
| `default`            | `slot`                           | —                          | Receives { item, index }; content remains mounted as status changes.      |

A chronological list in application order, with themed connectors, state icons and Jolt entry/indicator motion. No autonomous progress or timer is inferred. Time is already formatted by the application; use formatDateTime for locale/timezone-aware timestamps. Keep stable keys when replacing or reordering data. Reduced motion follows the Mavis motion context.

Each entry arrives once, as it scrolls into view, rising a little after the one above it; entries already visible on load arrive in sequence. The connector toward the next entry draws down when it first appears, so a newly added step extends the line toward it. When a step becomes current, a ring ripples out from its icon once. Content keeps its place in the accessibility tree the whole time, and under reduced motion every entry is shown at once.

<<< @/../examples/catalog/shared/demos/TimelineDemo.vue
