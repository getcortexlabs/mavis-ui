# Horizontal sortable edge input on Android

Use a dedicated Android emulator at 1080 × 2400 in portrait with the catalog's default text size. The check uses the mounted SortableList component page in English or Portuguese. It changes the emulator's display size during a contact and restores its previous setting on exit.

Build the workspace, then build and install the native component page. Compile the test's touchscreen input driver against the installed Android SDK.

```sh
ns build android --path examples/catalog --env.identityCheck=sortable-list --no-hmr
adb -s "$ANDROID_SERIAL" install -r examples/catalog/platforms/android/app/build/outputs/apk/debug/app-debug.apk
mkdir -p artifacts/sortable-edge-input
javac --release 8 -cp "$ANDROID_HOME/platforms/android-36/android.jar" -d artifacts/sortable-edge-input test/native-input/SortableEdgeInput.java
"$ANDROID_HOME/build-tools/36.0.0/d8" --lib "$ANDROID_HOME/platforms/android-36/android.jar" --output artifacts/sortable-edge-input/input.jar artifacts/sortable-edge-input/SortableEdgeInput.class
adb -s "$ANDROID_SERIAL" push artifacts/sortable-edge-input/input.jar /data/local/tmp/mavis-sortable-edge.jar
python3 scripts/check-horizontal-sortable-android.py "$ANDROID_SERIAL"
```

The first contact holds at the far edge and reverses to the near edge before lifting the same finger. The Window Manager hierarchy supplies the actual horizontal scroll offset while the contact is down. The second drag changes the viewport width before release and verifies that the controlled order is unchanged. A fresh drag in the narrower viewport must move the first track to the end. This check runs against the realized horizontal list in LTR.
