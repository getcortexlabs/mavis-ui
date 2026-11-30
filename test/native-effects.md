# Visual effects on declared surfaces

Build the workspace and install the catalog dependencies as described in [Native catalog interaction checks](./native-catalog-interaction.md). Build the native applications with the effects fixture enabled.

```sh
ns build ios --path examples/catalog --env.effectsCheck --no-hmr --for-device false
ns build android --path examples/catalog --env.effectsCheck --no-hmr
for lang in en pt; do
  node scripts/check-native-effects.mjs ios "$SIMULATOR_UUID" "$lang"
  node scripts/check-native-effects.mjs android "$ANDROID_SERIAL" "$lang"
done
```

The runner installs the application and captures the display. It activates native catalog button callbacks in Lustre, Glyph and Prism. It verifies positive layout after the headline changes, the actual opaque glass background, and a decoded MImage whose source changes only after the dissolve completes. It then pauses a retained drawing, edits it while unloaded, returns to its tab, checks that the painter is still detached, resumes it and evicts the cached view. The native state report and full recording are saved under `artifacts/effects/<platform>/<language>/`. Emulator recordings use the Android emulator display encoder and require FFmpeg.

The Web cases for these components run in `glyph.browser.ts`, `glyph-lifetime.browser.ts`, `visual-effects.browser.ts`, `visual-surfaces.browser.ts`, `platform-effects.browser.ts` and `image-origin.browser.ts`. The retained drawing case compares SVG object identity both before and after cache reactivation, then checks model changes and a single release on eviction. The image cases use a second local HTTP origin and a response with a restrictive image CSP.
