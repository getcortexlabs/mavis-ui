# Controlled swipe deck (#514)

Use Jolt with format 2 interaction programs in the Web build, the NativeScript bundle and both native plugins. Rebuild the native application after changing Jolt. The test page mounts the production MSwipeDeck inside a scrolling MScreen. Its **Read counters** button reads the graph's own frame and event counters, including disposed instances. The only declared event is release. Moves counts the callbacks from the alternative drag session. The page never polls a graph on a frame.

Build the catalog from the repository root with Node 22. The touch probe identifies views and captures the current labels, rectangles and scroll position every 200 ms. The tests inject OS gestures.

```sh
npm run build
cd examples/catalog
npm ci
ns build android --env.touchCheck --env.motionCheck=deck
ns build ios --emulator --env.touchCheck --env.motionCheck=deck
cd ../..
adb -s "$SERIAL" install -r examples/catalog/platforms/android/app/build/outputs/apk/debug/app-debug.apk
node test/native-input/deck.mjs "$SERIAL"
xcrun simctl install "$UDID" examples/catalog/platforms/ios/build/Debug-iphonesimulator/catalog.app
ruby scripts/native-input-project.rb artifacts/deck/ios-test test/native-input/DeckTests.swift
xcodebuild test -project artifacts/deck/ios-test/MavisInput.xcodeproj -scheme MavisInputTests \
  -destination "platform=iOS Simulator,id=$UDID" -parallel-testing-enabled NO \
  -derivedDataPath artifacts/deck/ios-build CODE_SIGNING_ALLOWED=NO
```

The first 135 DIP swipe proposes Keep. The page refuses the change, so the card returns. The second swipe proposes Pass and advances. Both attempts must produce exactly one release each, even as native frames accumulate. Disabling must leave no active graph. After reattachment the session comparison uses the same distance with touch prediction requested, which exercises the existing JS move callback. A vertical swipe starting on the card must scroll the page while keeping the same model. The two counters measure different work. Neither elapsed time nor the presence of platform predictions can be inferred from them.

XCTest also relaunches with right-to-left text direction requested, performs one left swipe and taps the Keep and Pass buttons by their accessible names. At the end the buttons must be disabled and only the swipe can increment the release count.

On a fresh Android 13+ emulator, set just the catalog to Arabic for the second pass. The fixture's labels stay in English. The test checks the mirrored button order, then uses system Tab, Enter and Space keys to focus and activate the actions. The final command clears this test app's locale override.

```sh
adb -s "$SERIAL" shell cmd locale set-app-locales com.getcortexlabs.mavis.catalog --locales ar
node test/native-input/deck.mjs "$SERIAL" --rtl
adb -s "$SERIAL" shell cmd locale set-app-locales com.getcortexlabs.mavis.catalog
```

On Web, build the playground and run the tests with Playwright.

```sh
npm run web:build
MAVIS_PLAYGROUND_ONLY=1 npx playwright test deck-graph.browser.ts gestures.browser.ts creative-controls.browser.ts touch-prediction.browser.ts
```

The browser tests also exercise keyboard activation, physical direction under RTL, cancellation during a drag, replacement during exit, changing the threshold, a deterministic fast and slow release, the empty state, undo, and disposal. The velocity test uses browser pointer capture and synthetic movement timestamps. The other horizontal swipes use Playwright mouse input. Use the component demo for a manual check of the labels, decorative stamps and undo. The automated checks do not cover a physical phone, assistive speech or native external keyboards.

## Candidate review against format 2

| Surface                          | What owns its behavior                                                                                                                                                                                                                             |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MSwipeDeck                       | The same pan, bounded drag, mappings and release event run on Web and NativeScript. Vue decides once from the release distance and velocity. The opt-in prediction mode uses the existing drag session because the graph has no prediction option. |
| MSheet (#442)                    | The native bottom-sheet session owns keyboard following, sizing, accessibility actions and scroll handoff. Web can delegate scrolling to the browser. A graph has no layout or scroll-offset binding.                                              |
| MTabs (#443)                     | The current tab strip scrolls to measured button positions, and selected panels can be retained or remounted. There is no existing swipe track. A future panel pan can use a graph while the strip still needs measurement and scrolling.          |
| MImageViewer (#444)              | Zoomable owns pinch, double tap, the zoomed pan and vertical dismissal. There is no horizontal pager yet. A paging layer must first arbitrate with the live zoom state and preserve existing navigation.                                           |
| MCalendar (#445)                 | Month changes currently use controls and focused days. A future horizontal track can use panFromPress and relations, with day focus and the vertical page or sheet kept separate. No current swipe exists to replace.                              |
| MImageCropper (#451)             | Web gestures move and scale a preview layer with bounds derived from the source rectangle. The crop commits on release. NativeScript still updates the draft per sample.                                                                           |
| MScheduler (#451)                | Web gestures feed the current slot proposal. Slot and day hit testing, event height and neighbour layout still belong to the scheduler.                                                                                                            |
| MResizablePanels (#451)          | Both panel sizes and the accessible divider value follow the pointer throughout the drag.                                                                                                                                                          |
| MImageCompare (#451)             | The pointer can start an absolute drag, but the reveal needs clipping and a live value for the label and accessibility.                                                                                                                            |
| NativeScript MRangeSlider (#451) | Thumb layout and live model updates use the other thumb as a changing bound. Replacing the graph parameters cancels an active contact.                                                                                                             |

## One blocked contact (#452)

Use `--env.touchCheck --env.motionCheck=deck-stall` in place of the ordinary deck flags above. Use `--clean` for Android after changing build flags so the installed APK contains the new bundle. The dedicated fixture reads native view properties during the first rightward drag. It blocks the UI thread for 85 ms between two reads. On iOS, run just the controlled test with `-only-testing:MavisInputTests/DeckTests/testControlledRelease`. Read each result before launching another test.

```sh
node test/native-input/deck-stall.mjs android "$SERIAL"
node test/native-input/deck-stall.mjs ios "$UDID"
```

At the fixture's 90 DIP threshold, the stamp opacity follows `x / 90`, the lean follows `8 * x / 90` degrees and the next layer sits at `6 * (1 - x / 90)` DIP. Both reads must agree with all three mappings. The ordinary release assertions still apply. The Web graph test uses the same mappings in CSS pixels. These checks establish alignment across an interruption. They cannot show that input or presentation continued during the blocked interval.

## Um toque com a thread principal ocupada

Use `--env.touchCheck --env.motionCheck=deck-stall` e acrescente `--clean` no Android ao trocar a configuração. No iOS, rode apenas `-only-testing:MavisInputTests/DeckTests/testControlledRelease`. Execute o comando da plataforma acima antes de abrir outro teste. A sonda lê as propriedades nativas durante o primeiro arraste para a direita, ocupa a thread por 85 ms e lê de novo. Nos dois instantes, a inclinação, a opacidade do selo e a altura da próxima camada devem corresponder ao mesmo deslocamento. Essa evidência não mede quadros apresentados durante a pausa.
