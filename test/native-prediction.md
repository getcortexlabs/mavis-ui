# Android touch prediction

Use this isolated debug catalog to compare the same Mavis drag with and without
Jolt prediction. It measures the view's horizontal translation on a physical
Android phone. Inputs are synthetic. The digitizer, scanout and panel are
outside the measurement.

## Run

Use Node 22, the NativeScript CLI, JDK 21, Android SDK 36, `aapt`, Python 3
and an explicitly selected test device. Start at the repository root.

```sh
npm ci
npm run build
npm ci --prefix examples/catalog
node test/native/prediction/prepare.mjs
```

Check that `artifacts/prediction-android/App_Resources/Android/app.gradle`
includes the AndroidX dependency from the [motion guide](../docs/guide/motion.md#touch-prediction).
For a checkout predating that catalog dependency, add it to this generated
copy only. The test uses its own application ID and does not replace the catalog.

```sh
(
  cd artifacts/prediction-android
  export GRADLE_OPTS="-Dorg.gradle.workers.max=2 -Dorg.gradle.parallel=false"
  ns build android --no-hmr
)
apk=artifacts/prediction-android/platforms/android/app/build/outputs/apk/debug/app-debug.apk
pkg=com.getcortexlabs.mavis.measure515
aapt dump badging "$apk" | head -1
adb -s "${SERIAL:?Set the test device serial}" shell pm path "$pkg"
```

Proceed only if the APK reports exactly that package and the device has no
such package installed. Keep the phone unlocked and the test in front for
about four minutes. Each event goes to this Activity alone and the test
stops on loss of window focus.

```sh
adb -s "$SERIAL" install "$apk" &&
  adb -s "$SERIAL" shell am start -W -n "$pkg/com.tns.NativeScriptActivity"
```

Fetch the trace. Repeat this block if the report is still in progress.
The summary requires a completed run with 96 gestures and no errors.

```sh
adb -s "$SERIAL" exec-out run-as "$pkg" cat files/prediction.json > artifacts/prediction.json
python3 test/native/prediction/summary.py artifacts/prediction.json > artifacts/prediction-summary.json
```

After saving the trace, remove only the test package installed in this run.

```sh
adb -s "$SERIAL" uninstall "$pkg"
```

## Protocol

- Remount MCarousel, MSwipeActions, MSwipeDeck and MToast between gestures.
  Set the same injection key as the application's `touchPrediction` option.
  Compare the drag session in both modes. `drag-deck.js` omits the optional
  graph renderer for the deck so that changing executors cannot affect this
  comparison. The results say nothing about graph performance.
- Run three rounds, reversing the order of the modes in the middle round.
  Send a finger DOWN, moves every 8 ms and an UP through `dispatchTouchEvent`.
  Start at the center except on the toast, where the text scroll view consumes
  that contact. Start 9 dp below its top edge instead.
- Trace a 72 dp line at 300 dp/s, a 30 dp radius circle in one second and three
  sharp reversals at 750 dp/s (0 to −60 dp and back, resting 80 ms in each cycle).
  Hold the endpoint for 160 ms before release. Also flick 42 dp in 56 ms,
  releasing 8 ms after the last move.
- Sample `View.getTranslationX()` on each `Choreographer` callback. Interpolate
  the input one display interval after the frame timestamp. Pool frames across
  the three runs from the first displacement over 0.5 dp through release, with
  absolute horizontal speed at least 50 dp/s over a centered 20 ms window.
  Report mean and p95 absolute error. Measure overshoot separately at all
  speeds, outside [−60, 0] for the zigzag and beyond −72 dp after the line stops.
  The trace includes actual dispatch times to distinguish scheduling delay
  from the intended input timestamps.
- Observe Jolt's AndroidX offset directly, without querying twice. Count a
  horizontal correction above 0.001 dp and check that the view applies it.
  `closer` counts corrected moves closer to the interpolated input one display
  interval after the event than the uncorrected position would have been.
  This event-level estimate is independent of the frame measurement.
- Compare paired paths and timing, move coordinates and velocities, release
  coordinates, velocities and targets, component events, attachment and final
  position (rounded to 0.01 dp). Check that a held drag returns to its actual
  input before release.

## Reference run

Mavis 0.1.0-rc.24, Jolt 0.1.0-rc.27, AndroidX 1.0.1, M2103K19PG, API 36,
90 Hz, density 2.75. All 48 pairs matched. The guide reports the frame
measurements. Across all four components the event counts were

| Path   | AndroidX calls | Horizontal corrections | Closer one interval later |
| ------ | -------------: | ---------------------: | ------------------------: |
| Line   |            360 |                    264 |                       249 |
| Circle |          1,500 |                  1,404 |                     1,380 |
| Zigzag |          1,080 |                     24 |                        24 |
| Flick  |             84 |                      0 |                         0 |

Few corrections on sharp turns, overshoot at stops and the previously
measured Chromium overshoot give insufficient evidence to change a default.
The iPhone comparison needs hand-drawn touches with UIKit predictions.
For Web release decisions and real-pointer fallback, run
`npm run test:web -- touch-prediction.browser.ts --workers=1` against a built
playground. Those assertions use deterministic predicted events for the
lead tests and the browser's own events for the Firefox and WebKit checks.
