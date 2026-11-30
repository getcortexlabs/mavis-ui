# Native catalog interaction checks

The native catalog loads the shared Timeline, Tour, SwipeActions or Pagination demo in a scrollable screen. Each launch reads a request from the app's documents directory. The same simulator or emulator build can change component, language and theme between launches. The ordinary catalog uses its usual route.

Install the root and native catalog dependencies, and build the workspace packages. Use a dedicated booted iOS simulator and a dedicated Android emulator. These commands run from the repository root:

```sh
npm ci
npm run build
npm ci --prefix examples/catalog

ns build ios --path examples/catalog --env.catalogInteractionCheck --no-hmr --for-device false
xcrun simctl install "$SIMULATOR_UUID" examples/catalog/platforms/ios/build/Debug-iphonesimulator/catalog.app

ns build android --path examples/catalog --env.catalogInteractionCheck --no-hmr
adb -s "$ANDROID_SERIAL" install -r examples/catalog/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

Run each component in English or Portuguese (`en`, `pt`) and in the Mavis or Midnight theme (`mavis`, `midnight`). For example:

```sh
for demo in timeline tour swipe-actions pagination; do
  node scripts/check-native-catalog-interaction.mjs ios "$SIMULATOR_UUID" "$demo" en mavis --record
  node scripts/check-native-catalog-interaction.mjs android "$ANDROID_SERIAL" "$demo" pt midnight --record
done
```

The runner saves initial and final PNG screenshots, `acceptance.json` and the optional original-speed recording under `artifacts/catalog-layout-fixes/<demo>/<platform>/<language>/<theme>/`. It waits for the actual catalog page before starting the probe. Run one case at a time on each device.

- **Timeline** measures a wrapped workshop title alongside the entire `09:00–10:45 UTC` label, including the native text width. It activates the approval action and returns to the first entry.
- **Tour** checks that the title wraps and that the title and native editor stay inside the first target card. It opens the tour, advances and dismisses the popover. Run in both themes to compare screenshots.
- **SwipeActions** measures both edges of each 96 DIP exposed action and verifies Star, Unstar, Archive and Undo. The geometry probe drives the component's native gesture callbacks. For OS-delivered touch playback, use the same command with `--touch` in place of `--record`; the separate run saves its files under `touch/`.
- **Pagination** activates pages 2 and 5 and samples the selected slot's translation while the page window changes. Its report records whether the platform granted hardware-keyboard focus and whether it survived the loading state. Keyboard-focus availability depends on the device configuration.

The recordings in the guides name the simulator or emulator and how the controls were activated.
