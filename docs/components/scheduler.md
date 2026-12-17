---
title: Scheduler
---

# Scheduler

On Web and NativeScript, supply `gestureFor(id, action)` to coordinate a handle with another recognizer. Return a stable slot for each event and action (`move` or `resize`). The final time follows `slotMinutes`.

::: info RC.12.1
Included in RC.12.1 for Vue + Vite, Nuxt and NativeScript.
:::

<ComponentPreview component="scheduler" :height="1100" />

```vue
<MScheduler
  v-model="events"
  v-model:date="date"
  timeZone="America/Sao_Paulo"
  label="Studio"
  :days="7"
/>
```

| Prop                                  | Type                                  | Default             | Contract                                                                                                          |
| ------------------------------------- | ------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `modelValue / date / timeZone`        | SchedulerEvent[] / CivilDate / string | required            | Stable id/title and start/end epoch milliseconds; explicit IANA zone. Up to 500 events, maximum duration 31 days. |
| `days / startHour / endHour`          | 1\|7 / number / number                | 7 / 8 / 19          | Day/week view and ordered whole-hour bounds 0–24.                                                                 |
| `slotMinutes / hourHeight / dayWidth` | number                                | 15 / 80 / 180       | A 5–60 minute divisor of one hour; height 48–180 and width 140–500px/DIP.                                         |
| `now`                                 | number \| null                        | null                | The current instant in epoch milliseconds. Marks a line on its day; the app updates it as time passes.            |
| `disambiguation`                      | reject \| earlier \| later            | reject              | Repeated local times require explicit choice; nonexistent times are rejected.                                     |
| `animated / disabled`                 | boolean                               | true / false        | Jolt layout and editing lock. Events may be disabled individually.                                                |
| `label / id`                          | string                                | required / optional | Accessible component name and optional stable ID.                                                                 |

Overlapping events occupy separate lanes; multi-day events are clipped into daily segments. A text list exposes every event, including short/clipped entries, with zone offsets to distinguish repeated times. Select an event to move it by a slot/day or resize using explicit buttons. Large single-day segments expose move/resize gesture handles; short segments use the same explicit controls. Dragging is bounded to the visible day/hour range and snaps to slotMinutes. External model/date/zone changes cancel drafts. Moving preserves elapsed duration; resizing resolves the new wall time in the chosen zone. Intl is used on Web; native formatters on iOS/Android. Reduced motion disables decorative settling. No recurrence, resources, remote persistence, calendar sync or automatic conflict resolution is included.

`update:modelValue` → `SchedulerEvent[]`; `update:date` → `CivilDate`; `change` → `{id,start,end,kind}`; `select` → event ID; `error` → message.

Paging to another range brings its days and events in from the side they came from. A held event lifts slightly, a changed or selected event gives a small bump, and a refused change shakes the event and its message. With `now`, a line marks the current time on its day and its dot sends out a ripple each minute; the line is decoration and lets pointers through.

Motion uses Jolt and respects reduced motion. Use `:animated="false"` for static presentation.

Dragging within the same day and time slot reuses the proposed time. Crossing a slot recalculates it in the selected time zone. On the Web, only the active handle listens for scrolling or window resizing during a drag.

On the Web, Jolt tracks the handle. The event lifts slightly while retaining its scale, keeping pointer travel aligned with the time grid.

<<< @/../examples/catalog/shared/demos/SchedulerDemo.vue

## Desktop

The day and week views, lanes, event list and move and resize buttons are the shared ones, and the handles of a tall event are dragged with the pointer or stepped with the arrow keys, snapping to `slotMinutes`; times are read with Intl in `timeZone`, as on the Web. Events arrive and bump as elsewhere, but the neighbours of a moved event do not glide to their new lanes, and, as on every platform, the scheduler does not create events. See [Desktop components](../guide/desktop-components#mscheduler).
