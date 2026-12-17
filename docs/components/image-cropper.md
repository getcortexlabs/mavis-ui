---
title: ImageCropper
---

# ImageCropper

On Web and NativeScript, Jolt combines pan and pinch. Pass a stable `gesture` slot from `createMotionGesture()` to coordinate it with a sheet. Rotation stays in 90° steps because crop coordinates and both pixel exporters use axis-aligned source rectangles.

::: info RC.12.1
Included in RC.12.1 for Vue + Vite, Nuxt and NativeScript.
:::

<ComponentPreview component="image-cropper" :height="1100" />

```vue
<MImageCropper v-model="crop" :src="image" label="Cover" :aspectRatio="1" @export="saveExport" />
```

| Prop                   | Type                       | Default              | Contract                                                                                                      |
| ---------------------- | -------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src / modelValue`     | string / ImageCrop \| null | required / null      | Decoded image and controlled crop {x,y,width,height,rotation}; coordinates are pixels after quarter rotation. |
| `aspectRatio / output` | number / CropExportOptions | 1 / PNG, quality .92 | Aspect 0.1–10; output mimeType PNG/JPEG, quality 0–1 and optional width. Output dimensions 1–4096px.          |
| `animated / disabled`  | boolean                    | true / false         | Jolt settling and editing/export lock.                                                                        |
| `label / id`           | string                     | required / optional  | Accessible component name and optional stable ID.                                                             |

Drag to pan, pinch to zoom, or use the named direction buttons, zoom slider and 90° rotation button. Escape/pointer cancellation restores the uncommitted crop on Web. The model remains canonical; the app must accept emitted updates. A null model fits the source to the requested aspect. Clear modelValue when changing to an incompatible image/aspect. Web exports a PNG/JPEG data URI through Canvas; remote images must permit CORS. iOS/Android use native image drawing and export a temporary file. The export object includes uri, width, height, mimeType and async dispose(); the consumer owns the result and must call dispose() after using a native temporary file. At most 40 decoded megapixels. This is raster cropping, without filters, arbitrary angles or SVG editing. Loading/export failures emit error; stale loads and exports are released on source changes/deactivation. Native accessibility uses explicit buttons as gesture alternatives.

`update:modelValue` → `ImageCrop`; `export` → `CropExport`; `load` → `{width,height}`; `error` → `{stage,message}`. Exposed `export()` returns `Promise<CropExport | undefined>`.

Motion uses Jolt and respects reduced motion. Use `:animated="false"` for static presentation.

The rule-of-thirds guides stay faint at rest and brighten while you drag or pinch, then fade back after you let go. The direction buttons, zoom slider, rotate and reset light them briefly too, and with `animated` the photo springs to the new crop. The guides are decorative and hidden from assistive technology.

The Web cropper listens for page scroll and window resize only during a gesture. Either cancels a pending crop. Rotation stays in 90° steps so the pixel coordinates of the exported rectangle remain aligned with the rotated image.

On the Web, drag to pan, pinch or use Ctrl with the wheel to zoom. An ordinary wheel scrolls the page. Jolt moves the preview throughout the gesture and Mavis commits the crop on release.

<<< @/../examples/catalog/shared/demos/ImageCropperDemo.vue

## Desktop

On the Mac and on Windows the frame moves over the picture with a drag or the arrow keys, and the slider and `+` and `-` zoom; the result is the rectangle in `modelValue`. The hosts cannot encode or rotate a picture yet, so there are no export or rotate buttons, `export()` reports an `error` with stage `export`, and on the Mac a picture saved at a resolution other than 72 dpi is measured in points. See [Desktop components](../guide/desktop-components#mimagecropper).
