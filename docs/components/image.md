---
title: Image
description: An image, thoughtfully presented.
---

# Image

An image, thoughtfully presented.

::: info Added in alpha.7
Available in Mavis `0.1.0-alpha.7`.
:::

<ComponentPreview component="image" />

```vue
<m-image src="https://example.com/print.png" alt="Art print" :aspectRatio="4 / 3" />
```

Reserves space during loading and failure. Obsolete source results are ignored. Uses platform loading, without its own global cache or a network cancellation guarantee.

| Property                    | Type                       | Default                             | Description                                                                                                                                |
| --------------------------- | -------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `src`                       | `string`                   | `required`                          | Local image, data URI or URL according to the platform.                                                                                    |
| `alt`                       | `string`                   | `required`                          | Description; empty text for a decorative image.                                                                                            |
| `aspectRatio`               | `number`                   | `4 / 3`                             | Positive ratio that reserves height.                                                                                                       |
| `fit`                       | `cover  /  contain`        | `cover`                             | Crop or fit the image.                                                                                                                     |
| `radius`                    | `token  /  number`         | `md`                                | Theme radius or number.                                                                                                                    |
| `loadingLabel / errorLabel` | `string`                   | `Loading image / Image unavailable` | Loading and error copy.                                                                                                                    |
| `reveal`                    | `fade  /  settle  /  none` | `fade`                              | How a decoded photo appears.                                                                                                               |
| `zoom`                      | `number`                   | `1`                                 | Largest pinch or double-tap scale, up to 8. Above 1 the photo owns its transform, so `motionSurface` cannot be set.                        |
| `gesture`                   | `MotionGesture`            | —                                   | Experimental. Receives the photo pan and pinch while `zoom` is above 1, for [gesture relations](/guide/platform-motion#gesture-relations). |

<<< @/../examples/catalog/shared/demos/ImageDemo.vue

`load` and `error` emit the source that completed. An empty source displays the fallback without starting a request. If a photo was visible, it fades out and its image view is released. Explicit `height` takes precedence over the computed ratio; otherwise width and `aspectRatio` reserve the image space.

## Reveal

A decoded photo fades in by default. With `reveal="settle"` it also eases in from a slight zoom and, on the Web, comes into focus from a soft blur. The reserved frame shimmers while the image loads, and if it fails the fallback text slides in instead of popping. `reveal="none"` shows the photo at once.

```vue
<m-image :src="cover" alt="Lighthouse at dusk" reveal="settle" />
```

The reveal plays each time a new source finishes decoding. It never delays `load`, `error` or the accessible name. Under reduced motion the zoom is skipped, and the fallback appears without travel (on the Web, at once). Native renderers fade and settle the photo but do not blur it, because the iOS backend is a tinted material rather than a content blur. When you pass your own `motionSurface`, the built-in reveal steps aside.

Experimental image, icon, Sheet and Dialog integrations are described in [Images and physics](../guide/platform-motion). They require Jolt RC.11 and are included in Mavis alpha.8.

## Responsive Web images

**Included in alpha.11.** `srcset`, `sizes`, `loading` (`eager` or `lazy`), `decoding` (`sync`, `async` or `auto`) and `fetchpriority` (`high`, `low` or `auto`) go to the inner `<img>`, with no default override. IDs, classes, styles and other wrapper attributes stay on the outer container. Keep a fallback `src` and the reserved aspectRatio.

```vue
<m-image
  src="/photo-320.webp"
  srcset="/photo-320.webp 320w, /photo-960.webp 960w"
  sizes="(min-width: 800px) 50vw, 100vw"
  loading="lazy"
  decoding="async"
  fetchpriority="low"
  alt="A landscape"
  :aspect-ratio="1.5"
/>
```

Changes to src, srcset or sizes invalidate pending load/decode results while preserving geometry. The browser chooses the candidate and scheduling; `loading` does not guarantee request timing. These attributes are Web-only. Ripple/distortion may use the selected image, but dissolve source replacement rejects an active srcset because the application owns responsive source selection.

After an image has loaded, changing its source keeps the previous picture visible while the next one loads. The two cross-fade once the new picture is ready. The first image still uses its configured reveal.

## Desktop

On the Mac and on Windows the host loads the picture off the drawing thread, keeps the frame while it loads and shows the error label if it fails. `srcset`, `sizes`, `loading`, `decoding`, `fetchpriority`, `sharedTag`, `returnEntry`, `zoom` and `gesture` are accepted and have no effect there. See [Desktop components](../guide/desktop-components#mimage).
