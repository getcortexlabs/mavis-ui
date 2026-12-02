---
title: NumberFlow
---

# NumberFlow

::: info Added in RC.11.1
Included in Mavis 0.1.0-rc.11.1 for Vue + Vite, Nuxt and NativeScript iOS/Android. Keep core and renderers on the same version.
:::

<ComponentPreview component="number-flow" :height="850" />

```vue
<MNumberFlow
  :value="revenue"
  label="Revenue"
  locale="en-US"
  :format="{ style: 'currency', currency: 'USD' }"
/>
```

| Prop                             | Type                         | Contract                                                                             |
| -------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| `value`                          | `number`                     | Required finite canonical value.                                                     |
| `locale / format`                | `string / NumberFlowFormat`  | `en-US`; consistent server/client formatting.                                        |
| `formatValue`                    | `(value: number) => string`  | Overrides locale formatting.                                                         |
| `duration / animated / announce` | `number / boolean / boolean` | `650 / true / false`. Polite announcements are opt-in.                               |
| `variant / tone / label`         | Text variant / tone / string | Typography and accessible label. Default variant `title`.                            |
| `direction / bounce`             | auto \| up \| down / number  | Which way digits roll (`auto`), and spring bounce from 0 to 1.                       |
| `trend`                          | `boolean`                    | `false`. Shows a decorative green or red arrow for the direction of the last change. |

Jolt rolls the changing digits while the canonical formatted value remains available to assistive technology. Currency, grouping, decimal changes and rapidly replaced values use the same presentation. The first SSR/client paint is the final value, with no entrance from zero. Reduced motion settles immediately. Disabling animation stops the active effect. Use `formatValue` for an application-specific formatter, and keep its output deterministic between server and client.

With `trend`, a green arrow pops in when the value goes up and a red one when it goes down. The arrow appears from the first change, is hidden from assistive technology and leaves the accessible name and announcements as the value alone. `direction` forces the digits to roll up or down, for example for a countdown, and `bounce` tunes the roll's spring.

<<< @/../examples/catalog/shared/demos/NumberFlowDemo.vue

Web uses `Intl.NumberFormat`; iOS and Android use system number formatters. `format` accepts `style` (`decimal`, `currency`, `percent`), `currency`, `currencyDisplay` (`symbol`, `code`), `useGrouping`, `minimumIntegerDigits`, `minimumFractionDigits` and `maximumFractionDigits`. Symbols and spacing follow the system locale data. For compact notation, units or custom rules, supply `formatValue`.

## Desktop

On the Mac and on Windows the number is one native label formatted with `Intl.NumberFormat`; a new value rolls in from below or above as a whole, not digit by digit, and `trend` shows the same arrow. `bounce` has no effect because the desktop drivers run eased tweens, and `announce` speaks only on the Mac for now. See [Desktop components](../guide/desktop-components#mnumberflow).
