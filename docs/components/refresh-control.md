---
title: RefreshControl
---

# RefreshControl

::: info Included in RC.12
Available in Mavis 0.1.0-rc.12 for Vue + Vite, Nuxt and NativeScript. Keep the Mavis packages at the same version.
:::

<ComponentPreview component="refresh-control" :height="1000" />

```vue
<MRefreshControl label="Your morning edition" :refresh="refreshStories">
  <Stories :items="stories" />
</MRefreshControl>
```

| Prop                                                                                    | Type                   | Default        | Contract                                                |
| --------------------------------------------------------------------------------------- | ---------------------- | -------------- | ------------------------------------------------------- |
| `label / refresh`                                                                       | string / RefreshAction | required       | Accessible region name and application-owned operation. |
| `height / threshold`                                                                    | number                 | 480 / 80       | Viewport height and pull threshold in px/DIP.           |
| `disabled`                                                                              | boolean                | false          | Cancel pending work and pause refresh interaction.      |
| `refreshLabel / refreshingLabel / successLabel / errorLabel / retryLabel / cancelLabel` | string                 | English labels | Translate every state and action.                       |

Pull down at the top, or use the Refresh button. Supply an async refresh(context) callback. context.signal supports cancellation, and context.commit(() => updateState()) guards application updates against stale requests. Apply results inside commit; arbitrary writes performed by the application cannot be undone. Only one request runs at a time. Cancel, disabling, KeepAlive deactivation and teardown invalidate the active request. Error and success labels are configurable. Exposed methods: refresh() and cancel(). RefreshControl owns a bounded scroll region with a compact status header, not a native Page.

Pass stable string keys through `itemKeys` and render each row in `#item="{ itemKey, index }"`. Use the component handle’s `preserveAnchor(change)` for prepends. A refresh already preserves the visible row when you update the feed inside `context.commit(change)`. When switching feeds, change `sourceKey` to cancel the outgoing request and reset the scroll position.

The status line carries a decorative mark for each state: an arrow at rest, a spinning ring while refreshing, a check that pops on success and an alert that shakes on error. On NativeScript this mark is the only refresh indicator, and a screen reader hears `refreshingLabel`, `successLabel` or `errorLabel` when a refresh starts, succeeds or fails. Rows added after the first render, such as fresh stories committed by a refresh or a new feed, arrive in sequence. Reduced motion skips the row arrivals and the travel of the mark.

<<< @/../examples/catalog/shared/demos/RefreshControlDemo.vue

```ts
async function refreshStories(context: RefreshContext) {
  const response = await fetch('/api/stories', { signal: context.signal })
  if (!response.ok) throw new Error('Could not refresh')
  const items = await response.json()
  await context.commit(() => {
    stories.value = items
  })
}
```

## Desktop

A desktop has no pull gesture. A Refresh button in the toolbar runs the action, and so does `mod+R` (Command-R on the Mac, Control-R on Windows) while the control is shown; the same button cancels a running refresh and the status line under it names each state. `threshold` is accepted with no effect, and Windows does not announce the states yet. See [Desktop components](../guide/desktop-components#mrefreshcontrol).
