---
title: Calendar
---

# Calendar

On Web and NativeScript, swipe the day grid horizontally to preview the next or previous month. The calendar respects `min`, `max` and RTL. Paging preserves the selection. Tap a day to choose it. On narrow screens with horizontal overflow, scroll the grid and use the month buttons.

::: info Added in alpha.11
Included in Mavis 0.1.0-alpha.11 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="calendar" :height="850" />

```vue
<MCalendar v-model="dates" mode="range" label="Your next escape" initialMonth="2026-11" locale="en-US" />
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue / v-model` | `CivilDate or DateRange or null` | `null` | ISO date in single mode, start/end object in range mode. |
| `mode` | `single or range` | `single` | Single date or inclusive range. |
| `min / max / unavailableDates` | `CivilDate / CivilDate / readonly CivilDate[]` | `— / — / []` | Bounds and unavailable dates. |
| `initialMonth / locale / firstDayOfWeek` | `string / en-US or pt-BR / number` | `2000-01 / en-US / locale` | Deterministic empty month; no implicit clock access. |
| `today` | `CivilDate or null` | `null` | The app's current date, marked with a small dot and `aria-current="date"`. |
| `disabled / readonly` | `boolean` | `false` | Prevents selection; readonly permits month browsing. |

Inline calendar using the same civil-date arithmetic as the date pickers. Dates are not timestamps and no timezone is applied. The first click sets start; the second completes the range and may precede start. A range spanning an unavailable date emits invalid and preserves the first endpoint. Clicking after a complete range starts a new one. Mounting never steals focus. Web provides one Tab stop, arrows, Home/End and PageUp/PageDown; native uses buttons and horizontal scrolling for large text. Use footer for a legend or actions.

## Motion

The calendar moves with Jolt. Changing month slides the grid in from the side you are heading to, mirrored in right-to-left layouts, while the month title rolls up or down. The chosen day pops, and completing a range fills the band from the date you picked first toward the new one. Once a start is set, hovering or moving focus across days previews the band on the Web. A refused range shakes the calendar once.

Mavis never reads the device clock, so pass `today` yourself when you want it marked. Values, focus and announcements change immediately; motion is decoration and follows the reduced motion preference.

On the Web, `createMavisServices()` is enough to announce a range that crosses an unavailable day. Choose another end date to finish the range from the same start.

<<< @/../examples/catalog/shared/demos/CalendarDemo.vue

## Desktop

On the Mac and on Windows the month is a grid of native buttons with one tab stop: arrows move the day, Home and End reach the ends of the week, Page Up and Page Down change the month (with Shift, the year) and Enter or Space chooses the day. Ranges, unavailable days, `today`, the locale and the first day of the week work as on the Web, and the pointer previews a range. See [Desktop components](../guide/desktop-components#mcalendar).
