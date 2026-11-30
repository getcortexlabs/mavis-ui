# Kanban destination edge scrolling

Build and install the catalog with `--env.catalogInteractionCheck` using the commands in [Native catalog interaction checks](./native-catalog-interaction.md). The shared route is `/checks/kanban-transfer`. On Web, run the `kanban-transfer.browser.ts` Playwright suite. It holds a pointer still, checks that the destination moves more than 350 CSS pixels, verifies the keyed insertion marker and counts both emitted events. It also covers cancellation, model and column replacement, an empty destination, and clipping when the source starts inside a scrollport.

## iPhone simulator

Set the route and language in the installed catalog's documents directory. The original recordings use iPhone 17 Pro in portrait with the default content size, in English and Portuguese.

```sh
app=com.getcortexlabs.mavis.catalog
data=$(xcrun simctl get_app_container "$SIMULATOR_UUID" "$app" data)
printf '{"path":"/checks/kanban-transfer","lang":"en"}' > "$data/Documents/catalog-adoption-route.json"
xcrun simctl terminate "$SIMULATOR_UUID" "$app" || true
xcrun simctl launch "$SIMULATOR_UUID" "$app"
ruby scripts/native-input-project.rb artifacts/kanban-xc test/native-input/KanbanTransferTests.swift
xcodebuild test -project artifacts/kanban-xc/MavisInput.xcodeproj -scheme MavisInputTests -destination "platform=iOS Simulator,id=$SIMULATOR_UUID" -parallel-testing-enabled NO
```

XCTest holds the cover card near the lower edge of the destination for 2.3 seconds. It reads the accessible result and asserts that one model update and one move placed it ahead of a previously hidden page. Change `lang` to `pt` and relaunch to repeat the recording in Portuguese.

## Android emulator

Enable the same route on the installed app, then compile and push the touchscreen driver using the host SDK.

```sh
app=com.getcortexlabs.mavis.catalog
adb -s "$ANDROID_SERIAL" shell am force-stop "$app"
adb -s "$ANDROID_SERIAL" shell run-as "$app" mkdir -p files
printf '{"path":"/checks/kanban-transfer","lang":"en"}' |
  adb -s "$ANDROID_SERIAL" shell run-as "$app" tee files/catalog-adoption-route.json
adb -s "$ANDROID_SERIAL" shell am start -n "$app/com.tns.NativeScriptActivity"
mkdir -p artifacts/kanban-input
javac --release 8 -cp "$ANDROID_HOME/platforms/android-36/android.jar" -d artifacts/kanban-input test/native-input/KanbanTransferInput.java
"$ANDROID_HOME/build-tools/36.0.0/d8" --lib "$ANDROID_HOME/platforms/android-36/android.jar" --output artifacts/kanban-input/input.jar artifacts/kanban-input/KanbanTransferInput.class
adb -s "$ANDROID_SERIAL" push artifacts/kanban-input/input.jar /data/local/tmp/mavis-kanban-input.jar
adb -s "$ANDROID_SERIAL" shell CLASSPATH=/data/local/tmp/mavis-kanban-input.jar app_process / KanbanTransferInput 540 350 1307
adb -s "$ANDROID_SERIAL" shell uiautomator dump /sdcard/kanban-transfer.xml
adb -s "$ANDROID_SERIAL" shell cat /sdcard/kanban-transfer.xml
```

The arguments are the finger's x coordinate, its starting y at the center of the cover grip, and its ending y. These example pixels match the recorded Android API 36 emulator in portrait at 1080 × 2400. For another screen, inspect the grip and destination using the UI hierarchy and adjust the coordinates so the center of the held card reaches the bottom edge. The 2.25-second stationary hold must advance the insertion marker, and the final text must read `1 / 1 · pN` for a later page. Restart the route before each run.

The native checks cover a mounted vertical destination scrollport. MSortableList continues to render its own rows. MVirtualList currently uses Core ListView on NativeScript. The recycled regular-grid adapter in Jolt requires a CollectionView-backed virtualizer and its realization and recycling notifications. That integration is tracked in [#185](https://github.com/getcortexlabs/mavis-ui/issues/185) and [#237](https://github.com/getcortexlabs/mavis-ui/issues/237).
