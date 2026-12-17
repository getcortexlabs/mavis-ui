# Touch prediction on Mavis surfaces

Use this isolated debug catalog to compare the same Mavis drag with and without
Jolt prediction. It measures the view's horizontal translation on a physical
Android phone. Inputs are synthetic. The digitizer, scanout and panel are
outside the measurement.

## Android run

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

## Android protocol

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

## Chromium reversal check

An additional check on Chromium 156.0.8078.4 with Playwright 1.64.1 used the
Android zigzag geometry in CSS pixels, a 390 × 844 viewport and 60 Hz frames.
Each pass moved from 0 to −60 px in ten steps and back in ten steps, then
held for ten steps. Repeat three cycles per drag. Dispatch via CDP at 8 ms
intervals with explicit timestamps. Measure the horizontal translation of the
element under test on each animation frame until release. Use the browser's
own `getPredictedEvents()` with application prediction disabled and enabled.
The median last predicted timestamp was 24 ms ahead of the event.

For each sample open a fresh playground page, adding `&touch-prediction` to
the route for the enabled mode. Use the locators in
[`touch-prediction.browser.ts`](browser/touch-prediction.browser.ts) and wait
for the toast announcement before starting. The numbers below are the maximum
distance beyond either endpoint in the three passes, in CSS pixels. Reverse
the order of the two modes in the middle pass.

| Component     | CDP source | Off       | On                    |
| ------------- | ---------- | --------- | --------------------- |
| MCarousel     | Touch      | 0 / 0 / 0 | 18.00 / 18.01 / 18.00 |
| MSwipeActions | Touch      | 0 / 0 / 0 | 34.06 / 34.04 / 34.04 |
| MSwipeDeck    | Touch      | 0 / 0 / 0 | 18.01 / 34.04 / 34.04 |
| MToast        | Mouse      | 0 / 0 / 0 | 34.04 / 34.04 / 34.04 |

Every enabled run overshot. The earlier #524 measurements in the motion
guide used different path lengths and speeds. Keep the two datasets separate.

## Other surfaces in #515

This inventory applies to Mavis 0.1.0-rc.24 and Jolt 0.1.0-rc.27. The
`predict` option belongs to `drag`. Existing touch behavior on the following
surfaces cannot be inferred from the four drags above.

| Surface                                   | Current implementation and next comparison                                                                                                                                                                                             |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MSheet (#442)                             | Both `sheet-motion.ts` and native `MSheet.ts` use `bottomSheet`. Its options lack `predict`. Intermediate snap points alone would not add prediction. When supported, test expansion, collapse, reversal and the handoff to scrolling. |
| MTabs (#443)                              | The strip scrolls and a press selects the panel. There is no horizontal panel drag. Compare the panel and indicator together once the swipe lands.                                                                                     |
| MImageViewer (#444)                       | Both renderers use `zoomable` and a separate `move` action for paging. A future horizontal page drag at rest scale needs its own measurements. Keep pinch, zoomed pan and vertical dismissal separate.                                 |
| MCalendar (#445)                          | `date-calendar.ts` animates the incoming grid. There is no continuous month swipe. Measure the grid inside and outside a sheet, including both date pickers, when it follows a contact.                                                |
| MImageCropper (#451)                      | The Web pointer map and native pan and pinch handlers in `advanced.ts` bypass drag. Jolt's combined `gestures` options also lack `predict`. Predicted display coordinates cannot drive crop export.                                    |
| MScheduler (#451)                         | `scheduler.ts` rounds pointer deltas to slots during move and resize. Only a future continuous display transform can lead. Released times must still come from real input.                                                             |
| MResizablePanels and MImageCompare (#451) | Web uses `partition-pointer.ts` and native uses pan handlers. Test divider movement only after a prediction-capable drag exists. Keep committed dimensions and comparisons on real coordinates.                                        |
| MRangeSlider (#451)                       | The NativeScript thumbs use `onPan`. A future drag could lead visually while values, keyboard input and accessibility events stay on real input.                                                                                       |
| MDialog and navigation                    | Web `interactiveModal` and `interactiveNavigation` lack `predict`. Native MDialog and vertical shared-entry drags currently do not forward the option.                                                                                 |

## Hand-drawn iPhone run

This is a protocol for a **pending** physical measurement. XCTest-generated
touches in the [Jolt iPhone trace](https://github.com/rafaelaugustos/jolt/blob/33bdc6b49739ef69e6cb752dcca3ee5b7af508b8/benchmarks/results/2026-12-13-touch-prediction.md)
had no UIKit predictions. A simulator or injected test can only check the
flow. The standalone Jolt lab measures a card. Use the Mavis fixture below to
measure the four actual surfaces.

1. Use the same npm setup as Android. Point `JOLT_SOURCE` at a local Jolt
   checkout containing `demo/native-fixture/platforms/ios/src/JoltPredictionTrace.{h,m}`.
   Match the source revision to the catalog's installed Jolt version. For
   RC.29 the observer is at `18a8ecf88de092cf0afc919324421bd2e59e8ff7`.
   Preparation marks the last sample per event in the generated test app's
   copy. The runtime still comes from the catalog lockfile.

   ```sh
   node test/native/prediction/prepare.mjs --ios "${JOLT_SOURCE:?Set the Jolt checkout path}"
   (cd artifacts/prediction-ios && ns build ios --for-device --no-hmr)
   ```

2. Use a development-signed build on a designated, authorized physical phone.
   Verify the built Info.plist has `com.getcortexlabs.mavis.measure515`.
   Install only that test build on a device with no existing copy of that ID.
   Record the device model, OS, build, package versions and orientation with
   the trace. Do not change system settings. The fixture neither injects
   gestures nor records the screen. It samples the test app's window only.
3. Keep the app in front in portrait. At **Go**, draw the indicated gesture
   with one finger and lift. Use the center of the surface, or the top margin
   of the toast outside the text and close button. Wait for the next **Go**.
   A fresh surface mounts for every contact. The sequence is MToast,
   MCarousel, MSwipeActions and MSwipeDeck. Each has four paths under both
   modes in three rounds. The middle round reverses mode order. The UI hides
   which mode is active.
4. Use three sharp left-and-back strokes of about 60 pt each, one 30 pt radius
   circle starting left over a second, a straight 72 pt drag left over
   240 ms, and a quick 42 pt left flick. For the first three paths, hold the
   final position for about 160 ms. Lift immediately for the flick.
   Keep the drag inside the action bound. Reject interrupted contacts,
   multiple contacts, wrong paths and passes that hit resistance. The fixture
   stops on suspension, a missing release or an invalid trace. It writes
   progress after every gesture. Save partial data before relaunching.
5. At **Complete**, copy only this app's trace to a fresh output path.

   ```sh
   xcrun devicectl device copy from --device "${UDID:?Set the test phone UDID}" \
     --domain-type appDataContainer --domain-identifier com.getcortexlabs.mavis.measure515 \
     --source Documents/prediction.json --destination artifacts/prediction-iphone.json
   python3 -B test/native/prediction/iphone-summary.py artifacts/prediction-iphone.json \
     > artifacts/prediction-iphone-summary.json
   ```

6. Verify `done` and the 96 passes. Remove only the temporary bundle installed
   for this run. Keep traces local. If a surface later qualifies for a default
   change, record it separately on the device and in Chromium.

### Reading the iPhone trace

The observer stores each real and coalesced touch in window points, its
timestamp, phase, last predicted coordinates if available, delivery time and
a flag for the final sample in the event.
Each display link frame includes its timestamp, target timestamp, presentation
translation and callback time. `moves` records real x, velocity and callback
time. `offsets` records the time and x/y offsets Jolt read. `releases` records
real x, velocity and target x. Inspect component events and attachment after
settling as in the Android test.

The summary keeps each pass separate. It compares the presented x with the
interpolated touch at the display link target time, above 50 pt/s. UIKit
recognizes a pan after some initial travel. Since Jolt RC.28 a drag counts
from touch-down. For a fresh zero-origin drag within bounds, the endpoint
minus the real release displacement should therefore be near zero. Inspect raw error, estimated initial travel and adjusted
error together. Check the three left turns in the raw samples against the
reported local extrema. The straight-line stop estimate assumes a final
160 ms hold. Compare similar travel, duration and release speeds across modes.
Hand-drawn releases will vary. Verify decisions against the real release data
for each pass independently.

Use `predictedEventFraction` for the share of UIKit move events with a
prediction. Each delivery counts once, including those with coalesced touches.
Older traces lack the final-sample flag and return null for this fraction.
`nonzeroXFraction` counts Jolt offset reads above 0.001 pt in magnitude
divided by all reads, or null when the predictor is off. Verify the resulting
displacement in the display frames. The device's maximum frame rate and
the median interval between observed targets are reported separately.

Missing or sparse predictions at the turns leave the comparison inconclusive. Inspect the
individual traces for visible overshoot and the return to the real input
after the 40 ms expiry. Neither a smaller average alone nor a run with no
predictions qualifies a component. The display link estimates presentation
timing and excludes digitizer and panel delay.
