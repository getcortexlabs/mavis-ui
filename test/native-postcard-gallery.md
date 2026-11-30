# Native postcard gallery input

Build and install the catalog with `--env.catalogInteractionCheck` as described in [the native interaction checks](native-catalog-interaction.md). Use a dedicated simulator or emulator and launch it at `/showcase/postcards`. Write `{"path":"/showcase/postcards","lang":"en"}` to `catalog-adoption-route.json` in the app's documents directory before launch. On Android, that file is under `run-as com.getcortexlabs.mavis.catalog` in `files`. Change `lang` to `pt` for the Portuguese touchscreen check.

The iOS XCTest and the Android system-input check each open the first postcard and pull down on its picture three times. The application veto keeps the first detail open. After moving the photo to the end, the second pull returns to the same card. The test opens it again and removes it. The third pull displays the collection and its fallback control.

```sh
ruby scripts/native-input-project.rb artifacts/postcard-input test/native-input/PostcardGalleryTests.swift
xcodebuild test -project artifacts/postcard-input/MavisInput.xcodeproj -scheme MavisInputTests -destination "platform=iOS Simulator,id=$SIMULATOR_UUID" -parallel-testing-enabled NO
python3 scripts/check-postcard-gallery-android.py "$ANDROID_SERIAL"
```

The iOS suite also returns to the moved card three times with the Back button. Each return must find the photograph in the last visible row and keep the card actionable. On Android, pass `--centered` to check the Back button with the photograph at rest.

Both platforms cover sending the detail to Home, returning to the app, vetoing the first return and accepting the second. To run that case on Android, relaunch the English or Portuguese route in its initial state and pass `--resume` to the Android command.

## Screen reader focus

Reset the English route before each run. The reader checks observe the focused element repeatedly after the return without moving the reader cursor. The reordered card is announced as “Above the clouds”. Removing the card focuses “Restore collection order”.

With Xcode 27 and an iOS 27 simulator, run XCTest as above using `test/native-input/PostcardVoiceOverTests.swift` as the source in a separate output directory. It enables VoiceOver in the open detail; the test exercises both returns in the foreground and disables the reader on completion.

On a dedicated Android emulator, enable TalkBack, finish its initial setup and dismiss any optional system notification prompt. Compile the instrumentation and run it against the foreground catalog. The example uses the host's debug keystore.

```sh
sdk="$ANDROID_HOME"
build="$sdk/build-tools/36.0.0"
jar="$sdk/platforms/android-36/android.jar"
out="$PWD/artifacts/postcard-reader"
mkdir -p "$out/bin" "$out/dex"
javac --release 8 -cp "$jar" -d "$out/bin" test/native-input/postcard-reader/PostcardReader.java
"$build/d8" --lib "$jar" --min-api 28 --output "$out/dex" "$out/bin/dev/mavis/postcardreader/PostcardReader.class"
"$build/aapt2" link -I "$jar" --manifest test/native-input/postcard-reader/AndroidManifest.xml -o "$out/probe.apk"
(cd "$out/dex" && zip -q ../probe.apk classes.dex)
"$build/zipalign" -f 4 "$out/probe.apk" "$out/aligned.apk"
"$build/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --key-pass pass:android --out "$out/reader.apk" "$out/aligned.apk"
adb -s "$ANDROID_SERIAL" install -r "$out/reader.apk"
adb -s "$ANDROID_SERIAL" shell am instrument -w dev.mavis.postcardreader/.PostcardReader
```

A successful Android run reports `INSTRUMENTATION_CODE: -1`. The instrumentation issues the mounted controls' accessibility click actions, then queries Android's accessibility focus with touch exploration still enabled.
