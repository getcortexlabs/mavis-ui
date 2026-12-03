---
title: AvatarGroup
---

# AvatarGroup

Preview for Vue Web and NativeScript on iOS and Android.

<ComponentPreview component="avatar-group" :height="660" />

```vue
<MAvatarGroup :members="contributors" :maxVisible="3" size="lg" />
```

Pass members in display order, each with a unique string `id`, a `name` and an optional image `src`. The first `maxVisible` portraits appear in the stack, followed by the count of additional people. The default is four portraits. Each uses the image and initials fallback from Avatar. Size accepts `sm`, `md`, `lg` and `xl`.

On Web, pointing at the stack opens the overlap a little from its middle, so every face shows in full, and closes it again when the pointer leaves. Nothing in the group takes focus, so there is no focus variant; touch screens and NativeScript keep the stack still. When the number of hidden people changes, the count bumps once on both renderers. The group never changes its own size: the stack opens outward by a few pixels on each side, so keep that room around it in tight layouts. With reduced motion the stack opens and closes without travelling, and the count changes without a bump.

<<< @/../examples/catalog/shared/demos/AvatarGroupDemo.vue

On Web, iOS and Android, keep member IDs stable when the group changes. A member leaving the visible stack fades out as the remaining avatars settle into their new positions.

## Desktop

On the Mac and on Windows the avatars overlap in one row and the ones past `maxVisible` become a count. Pointing at the group spreads the avatars apart. See [Desktop components](../guide/desktop-components#mavatargroup).

Removing a visible member fades its cell while the remaining avatars close the gap. Hover still spreads the faces independently of that movement.
