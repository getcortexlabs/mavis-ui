# Changelog

## Unreleased

- A Web table places the plain header of a column with `align: 'end'` at the end of the column, on the edge of its cells. In a right to left layout the header and the default cell follow the reading direction, as editable cells and sortable headers already did (#550).

## 0.1.0 — 2026-12-17

- Upgrade the nine packages together and use Jolt 0.1.0. See [stability and upgrades](docs/guide/stability.md) for the 0.1.x compatibility policy and experimental hosts. Use `create-mavis --update --dry-run` to review existing projects before installing (#406).
- Web and NativeScript add opt-in tab swipes, gallery paging and calendar month gestures. Horizontal gestures respect controlled values and reduced motion. Dividers and the native cropper use Jolt. The scheduler previews the held event before committing (#443, #444, #445, #451).
- Web defers viewer zoom and shared layout until opening. Sheet opening uses the smaller Jolt runtime. Compare initial, deferred and full-engine costs in the component report (#430, #546). Added functionality increases some total costs, especially calendar paging and dividers.
- NativeScript avoids measuring nested flexible layouts twice when their width is already known (#56). Filtering a native tree removes rows immediately while keeping focus handoff. Exit-only fades await rafaelaugustos/jolt#710 (#547).
- iOS choices preserve their disabled accessibility trait. Windows uses native selection and toggle semantics for supported controls. Device screen-reader verification remains open (#54, #112, #489).
- CI checks compressed sizes, compiler decisions and Web teardown, and records diagnostics for iOS simulator startup (#392).

## 0.1.0-rc.27 — 2026-12-17

- Upgrade all Mavis packages in an app together to `0.1.0-rc.27`. New projects pin Jolt RC.30. Existing projects keep their lockfiles until you update them.
- Update Jolt to `0.1.0-rc.30` in each host and rebuild native apps. In Vite production builds, some static configuration errors use short codes. The matching core and Web packages ship `dist/validation-messages.json` for lookup. Development retains the full messages.
- The Web cropper and scheduler load Jolt gestures on demand. The crop preview tracks pan, pinch and Ctrl-wheel and commits on release. Both components use text-only action buttons without the icon catalog (#451).

- `MVirtualList` validates a key sequence once per data change. Android releases editors in parked rows, and iOS keeps the structural anchor when a row height changes during a reload. Direct Vue lists only (#185).
- Web range sliders preserve edits made before Nuxt hydration without a transition on the focus halo.
- NativeScript sliders add decorative value bubbles, optional ticks and step feedback while keeping the platform slider and precise range editors. The slider releases its touch observer and bubble timer on unload. Web and mobile sliders animate preset changes and accept `hapticOnStep` (#450).
- `MSheet` accepts `snapPoints` and `v-model:snap` on Web and NativeScript. Multi-stop sheets support translated handle text and position-based dimming. Drag dismissal requires a new pull from the lowest stop (#442).

- Web buttons load width animation on demand and retarget it when the loading label changes. A named `MSwipeDeck` import with `mavisWeb()` keeps the layout engine out of startup. Loading the interaction graph also leaves the full engine out (#543). With Vue external and Vite 8.3.5, the local plugin build with the graph dropped from 118,255 to 96,049 gzip bytes. The same entry without the plugin grew by 1,181 bytes.
- NativeScript button icons share the press listener, including the password visibility button in `MInput`. Swipe bindings suppress the trailing tap without installing an extra move callback.

- A focused virtual Web table reaches its last measured row with one End press in WebKit. Home returns to the first row. Editors retain their own key handling. Scrolling within the same row window avoids re-rendering cells, and Tab searches only as far as the next editable cell.
- Local Web controls can report invalid dates and times with `createMavisServices()` alone. A rejected edit or a slider step can request immediate tactile feedback without loading the full engine (#541).
- Local Web imports of `MImageCompare` share image loading and replacement with `MImage` while omitting zoom and animated loading effects. The cropper and scheduler listen for page scrolling only during a gesture. The scheduler reuses a drag proposal within the same time slot.

## 0.1.0-rc.26 — 2026-12-14

- Use **Jolt 0.1.0-rc.29** across Web, NativeScript and desktop. New projects, the catalogs and the native adapter checks use the same version. The creator keeps `webJolt` as an alias for tooling that reads the RC.25 capabilities output.
- Keep the Mavis packages used by each app on **0.1.0-rc.26**. Update Jolt in each host, commit the lockfiles and rebuild native apps. If you use the optional `@rafaelaugusto/jolt-native` adapters, update them to the matching RC.29.
- Fix the direct NativeScript adapter build when Babel compiles `VirtualRows`. The shared row geometry keeps the same API and incremental update algorithm. Apps need no extra Babel plugins.
- Apps on Mavis RC.25 can already use Jolt RC.29. Existing projects keep their dependency choices until you update them.

## 0.1.0-rc.25 — 2026-12-14

Keep all nine Mavis packages on **0.1.0-rc.25** when updating a host. Web starters use **Jolt 0.1.0-rc.29**. NativeScript and desktop starters keep **0.1.0-rc.28**. A Web-only upgrade leaves existing native apps and lockfiles untouched. Rebuild native applications when upgrading their dependencies.

### Web startup and installation

- Install `createMavisServices` with local controls for small screens. The Vite and Nuxt starters use local imports, SVG icons and Jolt's compiler. `mavisWeb()` resolves static component tags. Choose individual SVG exports, an `iconNames` subset or selective component styles. The 1,998 public icon names and codes retain their original order and types.
- Register 100 global names with [`@getcortexlabs/mavis-web/lazy`](docs/guide/modular.md#lazy-catalog). Seventeen controls are synchronous and the remaining 83 resolve on first render. Add the features your own motion surfaces need and opt into shared navigation. The default entry remains synchronous.
- Load the sheet controller on first opening. Focus and dismissal remain available during a delayed or failed download. Compatible screens can use the scroll-only entry. Deck photos, icon effects, input message sizing, list drivers and chart modules load as needed.
- The core and Web packages ship public declarations, compiled code and required assets. For local source and declaration maps, use `build:debug` in a checkout.

### Collections and gestures

- Set `virtual` on [MDataTable](docs/components/data-table.md#window) or [MKanban](docs/components/kanban.md#window) to render a measured window on the Web. Selection, drafts, keyboard focus and controlled transfers follow stable keys. Measured lists update row offsets incrementally.
- Read `drag.x` and `drag.y` as motion values. With `mavisWeb()` the two swipe controls use Jolt's one-axis Web driver from the first contact. The default deck uses a shared interaction graph on Web and NativeScript. An active drag keeps its session when the graph loads (#452, #514).
- Plain buttons, chips, cards, `coreValues` and `scroll` can run on the Web core. Install `engine` in advance for custom layers. The button and card lights follow the pointer without reading bounds on each move. Global press listeners live only for the active press.
- Honor motion preferences for arrivals, confirmations, search results, breadcrumbs and route transitions, including changes during playback (#458).
- [Web route transitions](docs/guide/adopt-platforms.md#web-route-motion-and-touch-back) use the region's Jolt runtime with or without View Transitions. A new navigation starts from the current position. Vue Router and Nuxt accept an optional `outlet` and touch-only `edgeSwipe`. A rejected back gesture restores the page (#456).

### Native and shared behavior

- The NativeScript catalog compiles five Tempo curves. MGradientBackground and MParticleField keep their declared height inside columns on iOS and Android. MConfetti fits its content (#505).
- Touch prediction remains opt-in. The Chromium and physical Android comparison used synthetic input. All 48 Android pairs kept the same release and decision. The results do not establish a default benefit on other devices (#515).

## 0.1.0-rc.24 — 2026-12-13

All nine Mavis packages use version **0.1.0-rc.24**. Install **Jolt 0.1.0-rc.27** with the Web, NativeScript or desktop renderer and rebuild native applications after upgrading. On the Web, MSheet now moves on the browser's own scrolling in Chromium and Safari, so it keeps moving while the main thread is busy.

- Adopt Jolt 0.1.0-rc.27. The Web, NativeScript and desktop packages declare Jolt `^0.1.0-rc.27`. A sheet on Jolt's native scrolling gives its panel a definite height again, measures itself before a mouse drag releases and stays stable in WebKit through resizes and reveals, and a gesture-driven sheet created in a closed dialog stays through document changes. In WebKit, a drag on an interaction graph no longer starts a native drag.
- On the Web, [MSheet runs on native scrolling](docs/components/sheet.md#native-scrolling) in Chromium and Safari with Jolt 0.1.0-rc.27, so the panel keeps moving while the main thread is busy. Firefox, a sheet with a `gesture` slot and reduced motion keep pointer gestures, and the dialog reports the choice in `data-execution`. Includes Chromium and WebKit recordings.
- `createMavis({ touchPrediction: true })` and `createMavisServices({ touchPrediction: true })` draw MCarousel, MSwipeActions, MSwipeDeck and MToast where the platform predicts the finger is heading, and `motion.drag({ predict: true })` does the same for an application's own surface. It is off by default: in Chromium prediction about halved the lag on smooth paths but overshot sharp reversals by 17–55 px, and no phone has been measured yet. Releases, snapping and events keep the real input; Firefox and Safari supply no predictions and keep following the pointer. On Android the application adds `androidx.input:input-motionprediction` before turning it on. [Touch prediction](docs/guide/motion.md#touch-prediction)
- Compile the Web catalog's static motion with Jolt's Vite plugin. The Horizons heading enters from CSS when the scene renders instead of from the runtime, and plays from the server-rendered stylesheet in Nuxt. The Nuxt fixture checks compiled motion before and after hydration, with reduced motion and with Firefox's in-view fallback, in Chromium, Firefox and WebKit. The NativeScript catalog has no static presets, so it does not register curve tables; a unit test fails when that changes.

## 0.1.0-rc.23 — 2026-12-13

All nine Mavis packages use version **0.1.0-rc.23**. Install **Jolt 0.1.0-rc.24** with the Web, NativeScript or desktop renderer and rebuild native applications after upgrading. An application that installs Mavis with `createMavisServices` instead of `createMavis()` now passes the Web motion features its own surfaces and regions call; a method whose feature is missing throws an error that names it.

- Adopt Jolt 0.1.0-rc.24. The Web, NativeScript and desktop packages declare Jolt `^0.1.0-rc.24`. Jolt's Web feature entries no longer pull each other into shared chunks, so a code-split Mavis page bundles only the motion features it calls. Nothing changes in Mavis behavior: Jolt's compiled motion, native-scrolling sheets, interaction graphs and touch prediction are opt-in and are not used yet.
- The documentation home compiles its static entrances with Jolt's Vite plugin, which needs Jolt 0.1.0-rc.24. The heading, portrait, glints and board cards play from the server-rendered CSS at the first paint, and hydration no longer hides and replays them. With reduced motion they appear in place. Mavis components keep the Jolt runtime. [Compiled motion](docs/guide/web-motion.md#static-motion-compiled-at-build-time)
- On the Web, each component installs the [motion features](docs/guide/modular.md#web-motion-features) it uses, and surfaces and regions bind with their poses and playback. A page with one Button loads 85.7 KB of gzip JavaScript instead of 165.4 KB, and a pose a surface takes when it binds still applies before the first frame. `createMavis()` installs every feature. An application installed with `createMavisServices` passes the features its own surfaces and regions call, such as `createMavisServices({ motion: [values, drag] })` with the features from `@getcortexlabs/mavis-web/motion`.

## 0.1.0-rc.22 — 2026-12-13

All nine Mavis packages use version **0.1.0-rc.22**. Install **Jolt 0.1.0-rc.23** with the Web, NativeScript or desktop renderer and rebuild native applications after upgrading. Mavis 0.1.0-rc.21 declares Jolt `^0.1.0-rc.22`, a range that also accepts 0.1.0-rc.23; a project that stays on Mavis RC.21 must pin Jolt 0.1.0-rc.22.

- Adopt Jolt 0.1.0-rc.23, which moves every Web capability beyond `animate` into its own entry. Mavis calls each feature with the runtime or scope that owns it, so release, KeepAlive and region disposal behave as before. Application code that receives a scope from `useMavisWebMotion` passes it to those functions, for example `drawPath(scope, path)` from `@rafaelaugusto/jolt/web/stroke`. [Web motion](docs/guide/web-motion.md#web-html-and-svg)
- The NativeScript package installs Jolt's full engine when its native entry or the Vue services load. Press layers, `haptic` arrivals and decorations keep working in the Vue, Angular, React, Solid and Svelte renderers.

## 0.1.0-rc.21 — 2026-12-04

All nine Mavis packages use version **0.1.0-rc.21**. Install **Jolt 0.1.0-rc.22** with the Web, NativeScript or desktop renderer and rebuild native applications after upgrading.

- [Fields, images, placeholders and status marks](docs/guide/motion.md#replacing-content-in-place) cross-fade or turn when content changes in place. Clearing a photo restores the avatar initials and releases the outgoing image. Outgoing marks keep their previous ink, and validation and accessible names update immediately. Includes iOS and Android recordings.
- Adopt Jolt 0.1.0-rc.22. [Web virtual lists](docs/components/virtual-list.md#reordering-a-thousand-rows-on-the-web) keep the dragged row mounted through a continuous reorder. Native speed dials align their panel with the visible trigger in wide rows and stay open when Android repeats a scroll notification for the same offset. Web layout exits preserve static form values, simple SVG and generated text. Gradients support endless playback, and desktop loops hold when their view detaches.

- AppBar, TabBar and SpeedDial accept `material="glass"` or a shared `chromeMaterial` theme setting. They use Liquid Glass on iOS 26+, system blur on earlier iOS versions, and backdrop filtering on supported browsers. The bars follow contrast and transparency preferences. [Material and recordings](docs/guide/platform-motion.md#chrome-material)
- Updated the Toast, Chip, Skeleton and Progress motion guides and removed obsolete Web transition rules. [Motion guide](docs/guide/motion.md)

- Desktop hosts use Jolt for viewport entrances, translation between measured frames, scroll-linked surfaces, pointer input and endless loops. AppKit also drives numeric spring followers. MAppBar condenses at the scroll offset it shares with the screen. Kanban columns, collection exits and transfers follow keyed changes on desktop. [Desktop motion](docs/guide/desktop-components.md#regions)

- [ListDetail](docs/components/list-detail.md) pairs a list with the selected record. A narrow container shows one pane at a time with a Back action. Changing width keeps the detail mounted, including an unsent draft.
- [DataTable](docs/components/data-table.md) supports editing a cell by row key and column. A save can succeed, return a validation message or fail with a retry. External changes preserve a dirty draft and report the conflict.
- [VirtualList](docs/components/virtual-list.md) accepts measured rows with `rowHeight="auto"`, an estimated height and `scrollToKey(key, { align })` for feeds with mixed content.
- [SegmentedControl](docs/components/segmented-control.md) can wrap long choices across rows on Web, mobile and desktop. The marker follows selection across rows. On desktop a track click moves a slider to that step or the nearest range thumb, and a carousel drag can start over a nested button.
- On Web and NativeScript, Kanban siblings glide as space opens in a lane. Keyed collections use a shared exit recipe, transferred options can travel between lists, and a removed donut segment closes its arc. [Kanban](docs/components/kanban.md)
- Springs and tweens accept `repeat`, `repeatType` and `repeatDelay`. Skeleton pulses, badge rings and indeterminate progress share their cycles across renderers. [Motion recipes](docs/guide/motion.md)
- Desktop layout regions expose keyed viewport entrances and animate changes in child frames on AppKit and XAML. [Desktop motion](docs/guide/desktop-components.md)

- Desktop: the Mac host no longer closes its window on the first event. It used a window subclass whose `sendEvent` called `super`; once macOS observes a window (as it does when the window holds a text control on screen), the NativeScript runtime sends that call back to the subclass until the stack overflows. The host now uses a plain `NSWindow` and hands keys to the host in its event loop, after the menu and button shortcuts and before the focused control, as before ([#496](https://github.com/getcortexlabs/mavis-ui/issues/496)). Checks that sent keys with `host.window.sendEvent` use `host.sendEvent`.
- Desktop: an error thrown while the app mounts now ends the app with that error in production builds too, instead of leaving an empty window.
- Desktop: `<KeepAlive>` works in shared screens on the Mac and Windows hosts. The renderer accepts the container Vue keeps deactivated subtrees in, and takes their views out of the window without releasing them. MTabs `keepAlive` now goes through Vue's KeepAlive, so panel components get `onActivated` and `onDeactivated` as on the Web and NativeScript ([#481](https://github.com/getcortexlabs/mavis-ui/issues/481)). `host.find` no longer returns a node that is out of the window.
- Desktop: on Windows, buttons and interactive cards now scale while pressed and spring back, as on the Mac. The Windows backend never reported the press to the components. The Windows gallery reads the press scale and the resting reveal from the values the window presents ([#455](https://github.com/getcortexlabs/mavis-ui/issues/455)).
- `create-mavis --add-macos` and `--add-windows` install `vue`, `vue-router` and Jolt in the new host at the versions the project already uses, and say so in the preview. An import the check cannot follow (it does not resolve, leaves the project, or points at JSON, CSS or an asset) is listed with its file and line, without stopping the host. A starter screen reuses a `services.ts` higher in the shared root that already exports what it needs. Refusals from the configuration and path checks now print on standard output like the others. The host gets a `tsconfig.json` mapping `#mavis`, `#desktop-host` and `#shared-ui/*`, with a `typecheck` script running `vue-tsc` ([#479](https://github.com/getcortexlabs/mavis-ui/issues/479)). [Native Mac and Windows](docs/guide/native-desktop.md#add-a-desktop-host).

## 0.1.0-rc.20 — 2026-12-03

All nine Mavis packages move to this version together. Only the creator changes; the components and renderers are the same as in 0.1.0-rc.19, and Jolt stays at **0.1.0-rc.20**.

- `create-mavis --ota` sets up signed over-the-air updates for a project's NativeScript app with `@getcortexlabs/ota-nativescript` and Orbit. `init` adds the SDK and `ota-ns`, the build hook (with a `postinstall` that writes it again where npm 11 and pnpm skip dependency scripts), a manifest key outside the project, the keys in Orbit, a public-only `ota.config.json`, and a startup module that confirms the launch with `markReady()` before checking for updates in the background. `baseline` records the store binary's native fingerprint. `publish` prepares the release bundle, refuses native drift with the section that changed, packs, verifies, uploads to Orbit and assigns `--channel` at `--rollout`; `--dry-run` stops before the upload. `--local` and `serve` test the loop against `ota-ns serve`. The Orbit token is read from `ORBIT_TOKEN` and never written ([#493](https://github.com/getcortexlabs/mavis-ui/issues/493)). [Over-the-air updates](docs/guide/ota-updates.md).

## 0.1.0-rc.19 — 2026-12-03

All nine Mavis packages share this version, including the new `@getcortexlabs/mavis-desktop`. Install Jolt **0.1.0-rc.20** with any renderer, then rebuild native apps; the NativeScript, Web and desktop renderers declare `^0.1.0-rc.20`.

- New package `@getcortexlabs/mavis-desktop`: the Mavis components for the NativeScript Mac and Windows hosts, written once for both systems over a shared layout engine. Each component takes the properties of its published contract. Rows size children from content instead of dividing the width, text wraps and clamps, cards draw elevation on the Mac, and the app follows the system appearance through the same themes as the other hosts. [Desktop components](docs/guide/desktop-components.md).
- Desktop layout: MStack applies its `responsive` breakpoints from its own width, MSeparator draws a line in the border colour, MMasonry lays tiles into columns, MResizablePanels has a divider moved by drag and keyboard, and MVirtualList creates only the rows in view. MCollapsibleHeader follows the scroll of its content, and MRefreshControl refreshes from a button and `mod+R` instead of a pull. MPlatform and `useMavisPlatform()` report `macos` or `windows`, with `isDesktop` and `only="desktop"` for both ([#477](https://github.com/getcortexlabs/mavis-ui/issues/477)).
- Desktop media: MImage keeps its frame while loading, MAvatar and MAvatarGroup show photos over initials, MImageViewer opens above the screen with keyboard zoom, pan and paging, MImageCompare moves its divider by drag and keys, MImageCropper edits the crop by drag, keys and zoom, and MCarousel turns by buttons, indicators, arrows and drag. The desktop hosts do not export or rotate a cropped picture.
- Desktop feedback: MBadge, MChip, MProgress, MSkeleton, MToast, MTooltip and MNotificationCenter. Toasts and tooltips open above the screen and give the keyboard back when they close; `useToast({ scope: 'app' })` works through `createMavis({ toast })`. The skeleton shimmer sweeps on the Mac and pulses on Windows.
- Desktop choices: MCheckbox, MSwitch, MRadioGroup, MSegmentedControl, MSlider, MRangeSlider, MNumberInput, MRating, MPinInput, MFormGroup and MFormErrors, drawn from the theme. A radio group, a segmented control and each slider are one Tab stop moved by the arrow keys. The fields open their lists inside the window beside the field: MSelect, MMultiSelect, MCombobox, MTreeSelect, MTagInput, MSearchBar, MColorPicker, MFilePicker (through the system file dialog and dropped files), MComposer (sends with Command-Return or Control-Enter) and MTransferList.
- Desktop overlays: MSheet, MDialog, MPopover, MMenu, MCommandPalette, MTour with MTourTarget, and MSpeedDial open inside the window, keep the keyboard while open and give it back to the control that opened them. A menu takes the arrow keys and type-ahead and opens at the pointer on a secondary click; the command palette opens with Command-K on the Mac and Control-K on Windows. A sheet has no detents on the desktop: it takes its content height and scrolls.
- Desktop dates: MCalendar is a grid of day buttons with one Tab stop, moved by the arrows, Home and End and Page Up and Page Down. MDatePicker, MDateRangePicker and MTimePicker open their calendar or steppers in a layer under the field and give the keyboard back when it closes. MScheduler moves and resizes events by their handles, by drag or with the arrow keys, and reads wall time as the Web does.
- Desktop charts: MChart, MDonutChart, MSparkline, MHeatmap and MGauge are drawn as native shapes in theme colours. A chart and a heatmap are one control read by the arrow keys, each move announced, with a tooltip for the point under the pointer; moving the focus away clears the point the keys reached. The plot fades in once instead of drawing its lines, and new data is drawn at once.
- Desktop lists: MListItem, MAccordion, MTimeline, MDataTable, MTreeView, MKanban, MSortableList, MSwipeActions and MSwipeDeck. A table has sortable headers, row selection, arrow-key rows and columns resized by drag; a tree takes the tree keys and type-ahead; Kanban cards, sortable items, swipe rows and deck cards follow a pointer drag and also offer their moves from a menu or the keyboard. Cards and items move at once, without the arrival motion of the other hosts.
- Desktop motion: MAnimatedText, MNumberFlow, MMarquee, MConfetti, MParticleField and MGradientBackground run through the Jolt desktop drivers and timers, hold under reduced motion and release their views when removed. The marquee, particles and gradient also stop while the window is minimized or covered on the Mac, or hidden on Windows (minimizing on Windows is #490). A number rolls in whole rather than digit by digit, and the marquee and particles are not clipped on Windows yet.
- Desktop navigation: MAppBar names the window after its title, MTabBar, MTabs, MNavigationRail and MSteps move by the arrow keys as one Tab stop, MBreadcrumb expands its middle, and MPagination announces its status. `createDesktopNavigation` wraps a Vue Router, with Back and Forward on Command-[ and Command-] or Alt and the arrows; `useDesktopCommands` and `addDesktopCommands` add commands that join the Mac menu bar and answer to their shortcuts on Windows; `useWindowTitle` names the window. [Navigation and commands](docs/guide/desktop-components.md#navigation-and-commands).
- Move to Jolt **0.1.0-rc.20**: the NativeScript, Web and desktop renderers declare `^0.1.0-rc.20`, and the templates pin it. Rebuild native applications after upgrading.
- On Android 14 and later, a NativeScript `MSheet` follows the system back gesture before it commits and returns if the gesture is cancelled; a completed gesture reports `back`. The scrim, the drag and the back key take their reason from Jolt's close cause, and the handle's Dismiss accessibility action reports `swipe`. A sheet that is not dismissible shows no preview.
- On the Web, `viewportEnter` staggers surfaces by the order they arrive, as NativeScript does, so a surface that scrolls in on its own enters at once.
- Desktop entrances, the MMarquee strip and the MNumberFlow roll start in the same turn as the pose they start from, without the 32 ms wait the Mac needed before Jolt read the model value.
- NativeScript: shimmer, the dots, bars and ring loaders and the circular reveal now run on Android, so `MSkeleton effect="shimmer"`, the `MButton` loading indicator and the `MRefreshControl` ring animate there; `supports('shimmer' | 'loader' | 'circular')` is true on both systems.
- NativeScript: shimmer, loader, particle and confetti effects pause and play, and a retained surface suspends them while its KeepAlive screen is deactivated. `motion.haptic()` goes through Jolt's `haptic()`, and a region's `viewportEnter` uses Jolt's native viewport entrances, driven by scroll and layout; under reduced motion no entrance plays.
- Spring followers gain `stop()`, which holds the position until `resume()`, and `jump()`, which settles at the source's value, on native and on the Web.
- NativeScript `MRefreshControl` shows one indicator, its own status mark, and announces a refresh as it starts, succeeds or fails with `refreshingLabel`, `successLabel` and `errorLabel`.
- On desktop, scale and rotation pivot on the centre of an element, and a surface plays its springs, keyframes and delay through one Jolt handle. Buttons and interactive cards scale while pressed and spring back with the theme's press tokens; a control whose `motionSurface` belongs to the application dims instead. A badge's entrance and pulse grow as on the other renderers, rating stars tilt as they light up, `MAnimatedText` `settle` lifts the line once it lands, `MNumberFlow` `bounce` lands on a spring, and progress and toast fills grow from their leading edge.
- On the Mac, VoiceOver reads the state of the desktop controls: checkboxes (mixed included), switches as switches, the chosen radio, segment, tab and colour swatch, the options of the select, combobox, tree select and transfer list, and the row checkboxes of MDataTable. A selectable chip and the notification center filters read as toggle buttons. A mixed checkbox no longer carries its state in its name on the Mac.
- `maxLines` on MText, `columnSpan` on a child of MGrid and the `escape` event of MInput move from the desktop into the shared contract. The Web clamps with `line-clamp` and spans with `grid-column`, NativeScript uses the label's `maxLines` and a `colSpan` in its grid, and phones accept `escape` without a key to send it. `shortcut`, `selectable` and `testId` stay on the desktop; the desktop components guide gives the reasons.
- A desktop `press` reports `onFocus` and `onBlur`, and the host reports whether the window can be seen (`host.visible()`, `host.onVisibility()`): the occlusion state on the Mac and whether the window is shown on Windows, which does not yet tell a minimized window apart (#490).
- The desktop hosts read the keyboard before the focused control, so a dialog keeps Tab inside itself and Escape closes it, and they open files through the system panel (`createDesktopFilePicker`) or take them dropped on a view. They also draw SVG path shapes and linear gradients.
- Hosts generated by `create-mavis --targets macos,windows` and by `--add-macos`/`--add-windows` depend on that package instead of carrying a copy of the native host, the renderer and twelve components. `src/main.ts` installs it with `createMavis({ host, theme, darkTheme })`. A host generated by an earlier creator keeps working with its own copy; regenerate `apps/<target>` to move to the package. [Native Mac and Windows](docs/guide/native-desktop.md).
- `create-mavis --capabilities --json` lists desktop support per component and property on each host: supported, accepted with no effect, or refused, with the reason. An attribute outside the contract now stops the screen with an error naming the component and the attribute.
- On desktop, MButton takes `shortcut` (`mod+s`, `mod+shift+k`, `f5`) on both systems, MText takes `maxLines` and `selectable`, a child of MGrid takes `columnSpan`, and any component takes `testId`. `class` and `data-*` are ignored so a screen styled for the Web keeps working. `maxLines`, `columnSpan` and `escape` moved into the shared contracts in this release ([#476](https://github.com/getcortexlabs/mavis-ui/issues/476)).
- `create-mavis --add-macos` and `--add-windows` check the entry and the files it imports instead of every file in the shared folder, so a Web-only screen beside the entry no longer blocks the host. The check reads the desktop contract: slots a component does not have and refused properties are reported with their reason, and type-only imports from `#mavis` are no longer flagged.
- A font family written per platform accepts `macos` and `windows` names beside `web`, `ios` and `android`. Without them the Mac uses the `ios` name and Windows its system font. The `fontFamily` of the `button` and `input` component tokens now reaches the desktop controls.
- A shared file may keep its classes and its `<style>` block when a desktop host is added: the desktop ignores them, and the preview says so with the component properties that replace the declarations. HTML elements and inline styles are refused, each with the component or property to write instead. `create-mavis --check-portability` gives the same replacements for a whole shared folder. [Styles, classes and HTML](docs/guide/desktop-components.md#styles-classes-and-html-in-a-shared-file).
- A missing `--shared-root` or `--entry` names the path that was looked for and lists the Vue files that exist. Desktop adoption findings are grouped by file and kind with counts, and `--json` returns them as data. Refusals print on standard output and exit with status 1.
- Add `--starter` to write a starter entry that fits the desktop contract; a terminal offers it after a refusal.
- `--write` keeps `mavis.config.json` and `package.json` as they are apart from the desktop keys, and ends with the install and run commands for the project's package manager. Desktop hosts created with pnpm list the pinned Mavis core, Mavis desktop and Jolt versions under `minimumReleaseAgeExclude`.
- The Mac host takes `MAVIS_DESKTOP_OFFSCREEN=1` to run an app with no window on screen, for checks on a machine someone is using. The AppKit example in `examples/appkit` now runs on the desktop package.
- Known gaps: the Windows host draws no elevation shadow and does not announce alerts yet ([#478](https://github.com/getcortexlabs/mavis-ui/issues/478)); the Windows host does not report a checked or selected state to assistive technology yet, so a mixed checkbox carries it in its name there ([#489](https://github.com/getcortexlabs/mavis-ui/issues/489)); the Windows host does not tell a minimized window apart yet ([#490](https://github.com/getcortexlabs/mavis-ui/issues/490)). The remaining component families are tracked in [#461](https://github.com/getcortexlabs/mavis-ui/issues/461).

## 0.1.0-rc.18 — 2026-11-30

All eight Mavis packages share this version. Install Jolt **0.1.0-rc.18.4** when targeting both native and Web, then rebuild native apps. The NativeScript renderer declares `^0.1.0-rc.18.2` and the Web renderer declares `^0.1.0-rc.18.4`.

- Closing a Web Sheet releases its modal and restores focus even when dismissal changes in the same update or the exit animation is interrupted. Reopening during the exit keeps the new sheet active. [Sheet](docs/components/sheet.md).
- Seek through a scene of declared surfaces and values. Keyed layout preserves focus while a row grows or moves. Horizontal scroll and fixed-height virtual rows can drive motion through a declared scroll source. [Motion regions](docs/guide/motion-regions.md) · [Web capabilities](docs/guide/web-motion.md).
- Drag a sortable item horizontally or transfer a Kanban card between columns. Holding a card at a destination’s edge scrolls that column, and dropping commits the accepted position. A regular two-dimensional Web grid also accepts keyboard reordering. [Sortable lists](docs/components/sortable-list.md) · [Kanban](docs/components/kanban.md).
- Return a zoomed photo to its current thumbnail after reordering a virtual list. A deleted item returns to the collection control. A refused back action keeps the photo open, including after foregrounding the app. [Keyed photo returns](docs/components/image-viewer.md).
- Keep a content-sized photo sheet measurable before its image loads. Compose pinch and sheet drag, refresh a scrollable header, and drive a shared return gesture while keeping navigation under application control. The catalog exercises keyboard appearance, interactive return cancellation and focus across viewport changes. [Platform motion](docs/guide/platform-motion.md).
- Replacing a gradient, blur, text or image effect releases its previous owner. Preserve long Unicode headings and controlled icon artwork. Refresh raster effects after resize and drain finite particle emitters. Portable shapes support compatible path morphs, fill and trim. [Visual motion](docs/guide/visual-motion.md) · [Icons](docs/components/icon.md).
- Dispose a pending physics world when a body is replaced. Exercise gravity, optional haptic requests and manual sensor replay in the catalog. The optional development inspector samples declared surfaces and controls registered playback. Moving a Web surface outside the region releases the affected registration on the next read or command. [Platform motion](docs/guide/platform-motion.md) · [Motion inspection](docs/guide/motion-regions.md).
- A local comparison of 576 bars recorded a lower update-submission time for the existing chart SVG in Chromium, Firefox and WebKit. The decorative drawing batch submitted faster in the tested iOS simulator and Android emulator. The production chart keeps its existing renderers. Physical Android chart measurements, live device sensor delivery and inspector overhead on recent Android hardware remain open. The SwiftUI macOS target remains archived. [Benchmark](docs/guide/platform-motion.md#web-bar-chart-comparison) · [Chart measurements #246](https://github.com/getcortexlabs/mavis-ui/issues/246) · [Sensor delivery #256](https://github.com/getcortexlabs/mavis-ui/issues/256) · [Inspector timing #297](https://github.com/getcortexlabs/mavis-ui/issues/297) · [SwiftUI archive](https://github.com/getcortexlabs/mavis-ui/tree/archive/swiftui).
- Keep long Timeline titles and times side by side, and constrain custom Tour anchors to their available width on iOS and Android.
- Draw solid Box borders on the Web from the same `borderWidth` and `borderColor` props used by the native catalog. ColorPicker swatches now display their theme border.
- Skip layout animations when a collection receives the same ordered keys. Keep a focused Pagination button stationary when a page window shifts or keyboard focus enters during a running transition.
- Size SwipeActions buttons to the revealed area so the entire action is readable and tappable on both sides.
- The Web renderer now requires Jolt **0.1.0-rc.18.4**. Web Kanban preserves the point under the pointer when a card is picked up while responsive columns are moving. Releasing it over another column updates the controlled board and returns focus to its handle.

## 0.1.0-rc.17 — 2026-11-29

The eight Mavis packages share this release. Install matching Mavis versions and Jolt **0.1.0-rc.18.2**, then rebuild native apps.

- Adopt Jolt RC.18.2. The renderer peers now require it. On Web, ImageViewer now closes from inside `onSettled` once a zoomed photo has reset, no longer one microtask later.
- Surface drags take `fromPress`: on Web a drag may start on a button or link inside the dragged element once the pointer passes the movement slop, and the cancelled press delivers no click. MCarousel turns it on, so a slide that is an interactive MCard swipes from anywhere on it.
- A retained surface keeps its drawings through KeepAlive instead of rebuilding them on return, and edits made while the view is away apply when it comes back.
- Manual sensor replay (`replay(samples, { manual: true })`, `advanceTo`, `pause`, `play`) now works on NativeScript too.
- A Timeline entry that grows during a layout change keeps its top edge in place.
- On Web, a responsive MStack no longer animates its first width measurement, so a Kanban board opens with its columns in place instead of flying in from the stacked layout, and a card can be dragged right after the page loads.
- Add experimental shared navigation: give the picture on two screens the same MBox `sharedTag` and route through `useSharedNavigation()`; Jolt flies it between the routes on Web and on NativeScript (one flight owner per application, so the source can unmount). The route callback runs exactly once; results separate `navigated` from `committed`, report busy, cancelled, timeout and failed routes, and still route when no flight can start. Configure with `createMavis({ sharedNavigation: { navigationTimeout, transition } })`. A shared tag inside a KeepAlive view is released while the view is away and registered again when it returns. New Voyage showcase. On the Web, `createMavisServices` leaves it out to stay free of Jolt; install `createMavisSharedNavigation()` beside it to get flights.
- Gesture relations: `relateMotionGestures()` declares `waitFor`, `block` or `simultaneous` between live surface drags and component gestures before contact. `createMotionGesture()` creates a slot that MSheet, MImage, MCarousel, MSwipeActions and MSortableList fill with their own Jolt recognizer through a new `gesture` prop; relations connect once both are mounted, reconnect when a component replaces its recognizer, never let a stale recognizer clear its replacement, retry a relation requested mid-contact after that contact, and report `connected`.
- MImage gains `zoom` (1–8): pinch, double-tap zoom and pan on a loaded photo through Jolt, on Web and NativeScript. A zoomable photo owns its transform, so passing `motionSurface` with `zoom` above 1 throws.
- Interactive MDialog: a short drag returns to open without a model update, a vetoed swipe settles back with focus kept, an external `dialog.close()` closes it as `escape`, and parking the page in KeepAlive closes it as `navigation`. `interactive` stays Web only and is declared in `targetCapabilities`. Web MDialog borrows its motion region's runtime instead of creating its own.
- Web motion surfaces restate Jolt ownership conflicts (`WebSurfaceConflictError`) in Mavis terms: `surface.refresh()` for an intended size change, or dispose and recreate for other style writers. The error keeps `element`, `changes` and Jolt's original error as `cause`, and `isSurfaceConflict` is exported from `@getcortexlabs/mavis-web/experimental`. Motion cleanup failures name each underlying error in the `AggregateError` message.
- On Web, CollapsibleHeader and RefreshControl follow the effective reduced-motion setting of the region around them, including `configureMavisWebMotion(region, { reducedMotion })`: structural motion keeps following the scroll and the parallax settles.
- A scrolling NativeScript MScreen now owns keyboard placement like the Web one, so a Composer with `followKeyboard` inside it no longer moves twice.
- The CollapsibleHeader demo switches between two itineraries through `sourceKey`, and a new `/checks/scroll-keyboard` page exercises section ranges, surface conflicts and keyboard observation.
- Motion surfaces gain `glass()`: a controlled backdrop behind the surface's own content with `animate`, `set`, `stop` and a `snapshot()` reporting `css-backdrop-filter`, `solid` (forced colours, reduced transparency, no support) or `none`. NativeScript reports `supports('glass') === false`. Glass is refused on a surface that already paints a `backgroundColor`, since a component re-render would take the background back.
- Prism shows a shared glass panel with its own button and a capability-based opaque fallback, a button that stays clickable under the particle sky, and a success line that keeps reporting when reduced motion skips the confetti.
- Motion surfaces add `gradientText()`, a gradient clipped to a plain MText's own glyphs with an optional sheen that sweeps once and leaves a static fill; Web keeps the original text node and falls back to ordinary text under forced colors. MAnimatedText takes it as an opt-in `gradient` that takes over once the entrance lands.
- Motion surfaces add `drawing()`, a bounded batch of circles, rectangles and paths with shared styles, updated by id. Over 1,024 items or 64 styles it throws instead of drawing part of the data. Charts keep their current backend.
- `createMotionSurface({ lifetime: 'retained' })` keeps a surface's shapes, drawings and paint while a KeepAlive view or covered page is away: they pause on leave, resume on return, and stay paused if the app paused them. On Web, a retained surface's background and text gradients are repainted from their last values when the view returns.
- MIcon gains an opt-in `replace`: with a `motionSurface`, a change of `name` (or iOS `systemName`) plays Jolt's symbol replacement. The name and label stay app-owned, and the artwork always ends on the current name. New Glyph showcase.
- Shared motion surfaces gain `motion.haptic('light' | 'medium' | 'heavy')`, returning `{ backend, status }`: `native-impact` on iOS and Android, `vibration` on the Web or `none`, with `requested`, `disabled` under reduced motion, `blocked` or `unavailable`. A requested tap is never presented as felt.
- Sensors cover every canonical kind with its unit: `rotation` (rad), `gravity`, `acceleration` and `linearAcceleration` (m/s²), `gyroscope` (rad/s) and `magneticField` (µT). `sensor.unit` and `snapshot().unit` name it, and `snapshot().sampleSource` says whether retained values came from the device or a replay. `sensor.replay(samples, { manual })` plays 2 to 10000 explicitly synthetic samples through one sensor only; the manual clock, `pause` and `play` are Web only.
- Field shows a shadow on a gravity value, a mid-air redirect that keeps its speed, a landing cue, three haptic weights with their real outcome, all six sensor kinds with units and live status, and a synthetic sample tilt. `/checks/field` adds KeepAlive and deterministic sensor fixtures.
- Catalog links with their own `navigate` use the address the hash router serves, so a modified or middle click opens the right page in a new tab.
- Kanban moves with intent: each column title sits beside a count pill that bumps when the count changes and shakes while a card hovers a full column, the held card leans into a sideways move, a card that lands by drag, keyboard or menu gives a small bump, the drop gap pops open, and cards added after mount arrive from above.
- Scheduler pages its days and events in from the side they came from, lifts a held event, bumps a changed or selected one and shakes a refused change with its message. The new `now` prop draws a current-time line on its day, with a dot that ripples each minute.
- NotificationCenter rings a bell when the unread count rises and shows the count as a pill. New messages arrive from above, dismissed ones slide out while the rest close the gap, and unread dots pop in and go out one after another on Mark all as read.
- Masonry tiles rise in reading order the first time the collection is on screen, once. Tiles added later arrive the same way, and a tile that receives focus settles at once.
- Swipe rows uncover their actions progressively: each action group grows from a faint, smaller pose as the drag reveals it, and actions bump one after another when a side opens (light haptic on NativeScript). Text in a swipe row is no longer selected while dragging.
- A SortableList row glows where it lands after a drag, a move button or a keyboard move, and rows added after the first render glow once as they arrive. NativeScript adds a light haptic on drop.
- SwipeDeck cards lean toward the drag, show an accept or reject stamp near the threshold and lift the cards behind them; the next card rises into place, and a card restored after `undo` comes back through the side it left. `animated: false` keeps the card flat without stamps. NativeScript decisions add a haptic.
- The ResizablePanels grip stretches and takes the primary color while held, and nudges toward the divider's movement on keyboard steps, adjustment buttons, snaps and limits.
- SpeedDial actions spring out from the trigger, nearest first; the first action, which takes focus, only fades in. Fixed: the per-action arrival never played because its surface sat on a Column, which does not take `motionSurface`.
- Experimental drag adds `onMove`, called on every input move with position and velocity, for decoration on other surfaces.
- CollapsibleHeader and RefreshControl rows added after the first render arrive in sequence, and RefreshControl's status line carries a mark for each state: an arrow at rest, a spinning ring while refreshing (Web and iOS), a check that pops on success and an alert that shakes on error. CollapsibleHeader's Back to top button wakes as the header collapses.
- Composer's send button lifts when the draft becomes sendable, shakes on Web when Ctrl/Cmd+Enter has nothing to send, and a ring spreads behind it when a message is sent; attachments pop in and leave through their row. New opt-in `counter` and `counterLabel` show the characters left before `maxLength`.
- Tour draws its outline as a ring that settles on the current target, marks progress with dots and brings each step's title and description in one after the other. New opt-in `spotlight` dims the other targets. Fixed: the active-target outline never drew on Web.
- NumberFlow can roll digits in a forced `direction` and tune its `bounce`. An opt-in `trend` pops a green or red arrow beside the number on each change; the accessible name stays the value alone.
- AnimatedText gains `delay` to chain lines and an opt-in `settle` that gives the line a soft lift once its last word lands.
- ColorPicker's preview shows an `Aa` sample and the colour code in whichever of near-black or white reads better, and its gradient angle follows the hue. Picking a palette colour bumps the preview and pops the chosen swatch. Core exports `colorLuminance`, `colorContrast` and `readableInk`.
- Marquee fades its edges on Web while it moves (`fade`, default true), and its play/pause control shows a glyph that pops when it switches.
- TimePicker's readout shows a glyph for the part of the day (moon, sunrise, sun, sunset) that pops when it changes; core exports `dayPart(time)`.
- Fixed: announcement-only text (`.m-sr-only`) was visible on the Web, including Kanban's move announcement and the DonutChart total.
- Fix a crash when a Web control's paint changed in the same update that removed it; `useComponentPaint` no longer animates a detached element.
- Pagination no longer slides the page button that has keyboard focus when the visible window shifts; pointer activation still animates.
- Timeline entries keep their top edge while a new entry arrives below them, and layout motion only runs when entries are added, removed or reordered.
- Fix GradientBackground throwing "Application changed the effect-owned background-image" when its colors change while Jolt's gradient effect is active, on both the dev server and production builds; the static fallback now reaches the element through a `--m-gradient-fallback` custom property.
- Fix MCalendar forwarding its own props, including a duplicate `id`, as attributes on the internal calendar; only the calendar's options are passed now.
- Hide PinInput's editor text, caret, selection and focus outline on Web, so typed digits no longer show faintly over the cells; focus, IME and one-time-code autofill keep working.
- Place Web Input icons, the trailing action and the editor padding with logical properties, so they mirror in right-to-left pages.
- The documentation contract check now reads Prettier-aligned tables and reports a documented prop that the component no longer has.
- Add expressive moment recipes to core: `momentMotion(theme, 'pop' | 'arrive' | 'bump' | 'shake' | 'leave' | 'ripple')` and a bounded `momentStagger`. Bounce and travel derive from the theme's motion tokens, so a theme with no release bounce stays calm. `useComponentMoment` plays one moment on a private surface in both renderers.
- Rework FilePicker into a drop zone. On Web, files can be dropped on the zone or pasted while focus is inside the picker; both use the same validation as the selector, and a refused batch shakes the zone. Rows show a thumbnail or an icon for the file kind, sizes in readable units, arrive with a short stagger, pop a check when an upload finishes and shake once on failure. New optional props: `dropLabel`, `dropActiveLabel`, `hint`, `formatSize` and an opt-in `celebrate` burst when the last pending upload finishes. Core exports `fileSizeText`, `fileKind` and `fileKindIcons`.
- Move the Web Switch thumb with Jolt: it settles with the theme's spring, stretches while held and can be dragged across the track. A release past the middle requests the other value; a short drag that does not cross it changes nothing.
- Draw the Web Checkbox check and mixed dash as strokes, bump the mark and send one ring outward on selection. Radio dots pop in with a ring on Web. On NativeScript, a choice mark that appears after the control has loaded pops in with a light haptic; the initial state does not animate.
- Give the Web Slider a value bubble that springs above the thumb while it moves and leans against the direction of travel, plus a growing thumb. New optional props: `showValue` (default true), `formatValue`, which also supplies the accessible value text on every target, and `ticks` for up to twenty steps.
- Stars that light together in Rating rise one after another instead of all at once.
- Toasts spring in from the top edge, pop their tone icon and can be swiped away sideways; dragging pauses the timer. Opt into `countdown` (or `createMavis({ toast: { countdown } })`) for a line that drains with the real remaining time and holds while paused. Set `swipeable: false` to keep dismissal to the button and Escape.
- Alerts pop their icon on arrival and shake once for errors. The new `v-model:open` collapses an alert before it leaves the layout; the close button now also emits `update:open`.
- Progress follows known values with a short spring, pulses on reaching `max`, and can `celebrate` with a haptic and confetti. The indeterminate segment squashes at the edges and stretches across the middle.
- Skeleton adds `effect="wave"`, which syncs neighbouring pulses into one sweep, and an in-place hand-over: wrap the content, switch `loading`, and order arrivals with `index`.
- Badge bumps when its text changes, and adds `visible`, `appear` and `pulse`.
- EmptyState arrives in stages; its artwork floats while visible and, on Web, follows the pointer with a little depth. Turn this off with `animated: false`.
- Tabs move the indicator elastically toward the new tab and bring the panel in from the side of travel, mirrored in RTL. Only an inner wrapper moves, so the focusable panel stays still.
- SegmentedControl stretches its marker between segments with a light haptic on native. On Web the marker squashes when pressed, and dragging across segments selects the one under the pointer when released; the parent can still refuse.
- TabBar stacks each destination's icon over its label, glides a soft pill to the current destination and bumps the current icon. Destinations no longer use the primary button style.
- Accordion turns its chevron with a spring, bumps the item icon when it opens and lifts the body in after its height starts to grow.
- Steps show numbered marks joined by connectors that fill up to the current step; complete steps pop a check, steps in error shake once and the current step bumps when it becomes current.
- Make Button respond to the pointer on Web with a soft light and icons that lean their own way, hand loading labels over with an eased width, and add `useActionOutcome()` to confirm or refuse an action on the control that started it, with haptics where supported. A plain-text Web button that has loaded once wraps its text in `span.m-button-label`.
- Give interactive Cards a pointer-following glare and a hover/focus lift on Web; plain cards stay still.
- Finish a transition immediately, without motion, when a cached view is detached before its leave runs.
- Input: focus grows a ring, a new error shakes an unfocused field once, and the new `floatingLabel` prop rests the label inside an empty field and raises it into the border on focus or once filled, on Web, NativeScript and the framework adapters.
- NumberInput: each step bumps its button, and an arrow key at `min` or `max` shakes the blocked one; the edited number never animates.
- PinInput: digits pop into their cells, a completed code gets a wave across them, and a new error shakes the row while the real editor stays still.
- Select: the chevron turns with a spring, options arrive one after another as the sheet opens, and the chosen check pops in.
- Combobox: results arrive one after another inside rows that keep their roles, the chosen check pops in, and the field gains the Input focus ring and error shake.
- Grow Popover and Menu panels out of their trigger and shrink them back on close, on Web and NativeScript. Menu actions arrive one after another and the chosen action bumps before the menu closes; `select` still fires immediately.
- Pop Tooltip out of its trigger and, on Web, lean it a few pixels toward the pointer without ever covering the trigger.
- Grow Web Dialogs out of the control that opened them; NativeScript panels lift and settle with the theme's spring, and an `interactive` Dialog can be dragged down by its title to dismiss with reason `swipe`.
- Stretch the Sheet handle while it is held and spring it back on release.
- Chips pop their check in and let it shrink away before hiding, without changing their width; a parent list region can let removed chips leave gracefully.
- Avatars reveal a decoded photo with a fade that settles from a slight zoom, and switching to initials no longer breaks the Web renderer.
- Interactive list rows lean their chevron on hover, keyboard focus and press.
- Avatar stacks open slightly under the pointer on Web, and the overflow count bumps when it changes.
- Pagination marks the current page with a bar that travels to each accepted page and rides along when the page window shifts.
- Calendar, Date Picker, Date Range Picker and Time Picker move with Jolt: months slide and their titles roll, chosen days pop, a new range fills from its first date, Web previews the band before you pick the end, the new `today` prop marks the app's current date, refused dates shake their field, and the time sheet shows a rolling readout.
- Skip decorative panel arrivals under reduced motion, so content is fully opaque at once.
- AppBar can condense, by app state (`condensed`) or by following a Screen's scroll (`motionScroll`), and the NavigationRail highlight glides between destinations; Breadcrumb crumbs arrive and leave with the path, the CommandPalette cascades its results and marks the next action, and SearchBar animates its icon, Clear and Cancel and adds `searching`.
- Fixed: a collapsed NavigationRail no longer snaps back to its expanded width when it re-renders.
- DataTable, TreeView, TreeSelect, Timeline, MultiSelect, TagInput, TransferList and RangeSlider move with intent: sort arrows flip, branches and moved items arrive in sequence, chips pop in and leave through the list, a repeated tag shakes the one already there, timeline entries arrive as they scroll into view and draw their connector, and range handles show a value bubble with an optional `ticks` scale. DataTable gains `selectionLabel`. TreeSelect's row arrival, which never played before, now does.
- Charts play a first-sight entrance once per instance: Chart lines trace and bars grow, the donut ring closes, the sparkline draws to a new `marker` dot, the gauge arc sweeps and Heatmap days light up in a wave. Pointing at a mark lifts its series and quiets the rest; donut slices preview on hover and select on tap; Gauge adds `zones` that tint the track and are read with the value; Chart adds `animated`. Resizing or changing the theme no longer replays donut and sparkline drawings.
- Add `reveal="settle"` to Image (zoom-and-blur reveal, loading shimmer, gentle fallback). Add a stretching handle, keyboard nudge and opt-in `hint` to ImageCompare. Fade the viewer's backdrop and chrome while dragging to dismiss, and slide pages in. Give Carousel slides velocity-aware depth, rubber-band ends and a rolling counter. Light ImageCropper's thirds guides while adjusting.
- Fix the Slider's reduced-motion rule, which Chromium and WebKit discarded because it combined vendor pseudo-elements in one selector list.
- On NativeScript, count pills in DataTable and TransferList hug their text and Breadcrumb keeps its trail on one line with the current page underlined; the per-crumb arrival is Web only.
- Keep Nuxt's async context dependency bundled consistently during SSR and static builds with Vite 8. Apply the fix to the CLI template and document it for existing Nuxt applications.
- Redesign Heatmap with compact cells, localized month/weekday labels and a default intensity scale derived from the active theme. Fix cells exceeding their reserved bounds, keep zero distinct from positive activity, and make selected and missing days clear. Refresh the English/Portuguese catalog with a three-month activity example. The default `cellSize` is now 28; explicitly set 40 to retain the previous size.

## 0.1.0-rc.16 — 2026-11-25

The eight Mavis packages share this release. Install matching Mavis versions and Jolt **0.1.0-rc.18**, then rebuild native apps.

- Adopt Jolt RC.18. A standalone MComposer stays at rest for an undocked iPad keyboard. Native header and refresh transactions now capture Android scroll anchors directly after a programmatic scroll. Desktop MReveal fades in through the public Jolt AppKit and XAML drivers. Rebuild native apps after upgrading.
- Replace both theme variants with `setThemePair({ light, dark })` while preserving the current appearance mode. Nested providers support `v-model:theme-pair`.
- Interactive Web cards expose `aria-pressed` on their keyboard action. Web sheets finish closing when their options change during departure.
- Web skeletons resume pulse with the current document visibility. Circular effects restore each presentation’s interaction state on Web and iOS and reject calls from a replaced controller.
- Archive the SwiftUI compiler, starter and native validation on [archive/swiftui](https://github.com/getcortexlabs/mavis-ui/tree/archive/swiftui). The CLI creates and adopts NativeScript AppKit on macOS and XAML on Windows. Existing SwiftUI projects can keep their pinned RC.15 creator.
- Add controlled TagInput and SearchBar components and an AvatarGroup with overflow counts for Vue Web and NativeScript mobile. The bilingual catalog includes editable photo metadata, contributor credits and a searchable photo archive.
- Preserve keyed rows during a scroll-header update, cancel refreshes when the feed changes, reject obsolete gallery gestures and give resizing sheets ownership of composer keyboard avoidance.
- Verify the first Android masonry card starts at the board origin when both use the packed native layout.
- Document Zeep Labs' Notti as Mavis's official partner integration for mobile push notifications. [Push notifications guide](docs/guide/push-notifications.md).

## 0.1.0-rc.15 — 2026-11-20

Coordinate nine packages at `0.1.0-rc.15` with Jolt **0.1.0-rc.17**, NativeScript Core **9.1.4** and vue-router-ns **0.1.0**. This remains an experimental prerelease. The retained SwiftUI target uses the published JoltSwiftUI RC.16 package and its native CI is paused.

- Upgrade the source checkout, renderer peers and creator templates to Jolt **0.1.0-rc.17**. Remove Jolt-only Solid 2/Svelte 4 peer overrides now supported upstream; retain the separate NativeScript Core compatibility overrides. Rebuild native apps after upgrading. Windows native Jolt motion remains tracked in [Jolt #519](https://github.com/rafaelaugustos/jolt/issues/519), and SwiftUI native CI remains paused. The retained SwiftUI target stays on published JoltSwiftUI RC.16 until the separate RC.17 Swift package is available.

- Update NativeScript navigation to published vue-router-ns 0.1.0 and Core 9.1.4 in the creator and catalog. Align the direct native adapter test baseline with Core 9.1.4; experimental router APIs retain their upstream status.

- Pause SwiftUI native CI builds, packaging and UI acceptance while prioritizing NativeScript Mac/Windows. Keep the compiler, explicit CLI runtime and local harnesses available.

- Add NativeScript AppKit and Windows XAML desktop presets, per-OS dependencies, preview/apply adoption, doctor checks and standalone packaging. New Mac projects default to AppKit; explicit SwiftUI selection and legacy configurations retain the compiler pipeline. Desktop exposes its bounded component/prop contract, and Windows Jolt motion is tracked in upstream #519.
- Add CLI starters for the five direct iOS/Android frameworks, with isolated framework dependencies, package-manager configuration and generated-project acceptance. Desktop/Web remain Vue hosts.

- Add direct React NativeScript, Angular, Svelte Native, Solid Native and plain JS/TS adapters for the six neutral foundation contracts, with native views, scoped themes, controlled inputs and owned Jolt motion. Framework adapters are separate packages so their peers do not affect Vue or plain consumers.
- Add an installed-package iOS/Android catalog and acceptance matrix for all five integrations, with EN/PT setup, version pins, lifecycle ownership and explicit composition limits. This initial slice does not enable portable compilation; the creator presets are covered above.
- Publish four new framework packages alongside the existing five, with independent framework peers and coordinated exact Mavis dependencies.

- Keep native Kanban columns within a wide board and paint the source column above its neighbours during drag on Web and NativeScript. Verify visible drop geometry and paint order, including bilingual recordings.

- Restore a dragged Kanban card to its controlled position when a retained view reconnects; teardown cancels immediately instead of leaving an interrupted return animation on KeepAlive reactivation.

- Keep MCollapsibleHeader subtitles above opaque artwork with or without parallax.
- Align explicitly sized and percentage Box layers at the top left inside padding across Web, NativeScript and generated SwiftUI. Keep unsized container axes stretched and start direct Text content at the top.
- Let decorative, nested Mavis layouts in a native Screen overlay pass system taps and scrolling through while preserving interactive overlay controls.
- Add packed-package acceptance and recordings for Kanban drop zones and reduced-motion lifecycle, plus system-input overlay checks and paired Vue/TSX sized-layer checks.

- Run the standalone Swift trackpad policy before the parallel unit suite, for explicit local checks; native Swift compilation in CI is now paused. Compile asynchronously with the existing 90-second bound and retain compiler/cache/resource evidence without blocking Vitest worker updates.

- Delegate Web pointer availability to Jolt RC.16 and notify shared hover affordances when availability changes on Web and NativeScript. Jolt retains ownership of presence and resting values.
- Clip MCollapsibleHeader artwork to the current header bounds on Web and NativeScript while preserving the separate toolbar and section. Cover expanded/collapsed rendering with and without parallax.

- Reject shared list/record aliases that would diverge between JavaScript references and Swift values when mutated. Diagnose retained aliases and nested shallow copies at their source, preserve read-only sharing and local Set/Map reference behavior, and exercise independent copies in paired Vue/TSX conformance fixtures.
- Add a private NativeScript/AppKit Directory experiment: run the existing Vue screens, routes, store and async storage boundary as JavaScript; render native AppKit controls, retain per-window ownership and package a standalone app with Node and the runtime. Finite Reveal opacity uses Jolt core tracks with Core Animation. The current SwiftUI target stays available; new Mac investment prioritizes AppKit while broader SwiftUI parity expansion is deprioritized. See the EN/PT AppKit guide for the small component scope and acceptance limits.
- Adopt the Jolt RC.16 fixes and the newer RC.17 JavaScript baseline. Reinstall dependencies and rebuild native applications; align the optional `@rafaelaugusto/jolt-native` plugin to RC.17. The paused SwiftUI target retains its separate published RC.16 package.
- In Jolt Web, paused, hidden and stopped spring/derived values now report zero velocity while preserving momentum for resume. Existing Mavis gesture, collection and motion contracts remain unchanged; new RC.16 APIs require separate integration work.

## 0.1.0-rc.14 — 2026-11-13

Coordinate **five packages** at `0.1.0-rc.14`, including the new `@getcortexlabs/mavis-compiler`, with Jolt **0.1.0-rc.15**. This is an **experimental prerelease**, not a declaration of complete Mac parity. Keep core, renderers, compiler and creator aligned; reinstall dependencies and rebuild native applications after upgrading.

Mac parity issues [#338–#354](https://github.com/getcortexlabs/mavis-ui/issues/338) remain open. In particular, generated Mac scroll/header controllers and scalar expressions, shape drawing and continuous particles retain explicit unsupported or partial diagnostics. Check the [Mac capability matrix](https://mavis-ui.getcortexlabs.com/guide/macos-capabilities) before adopting a shared screen. The first publication of the compiler requires npm access to that new package before the creator can be published.

- Keep TreeSelect option hit boxes stationary during expansion/filtering; Jolt animates row opacity instead of moving interactive rows across newly revealed choices.
- Scope the generated Mac input label and focus to its editor so trailing actions, including clear, keep their own identity.
- Split CI compilation, delivery and runtime checks. This experimental RC.14 gates the representative Mac UI smoke set plus complete Swift compilation and packed delivery; the full Mac UI corpus remains an acceptance task. The first full run exposed initial chart hover/Combobox focus differences, Command Palette field lookup and Badge measurements. Other releases and explicit manual full runs retain the eight-shard UI gate.

- Expand the experimental Mac compiler to shared Vue SFCs as well as TSX. Both formats use one typed model and generate SwiftUI; Vue screens run as written on Web and NativeScript. Support props, named models, events, default/named/scoped slots and shared modules, with source diagnostics for unsupported syntax.
- Compile shared stores, typed asynchronous host services, watchers and mount/unmount effects to Swift. Generate store ownership and optional startup actions per window. The Directory starter keeps the same Vue search/details/edit screens; its hosts implement typed persistence through localStorage, ApplicationSettings and UserDefaults.
- Generate Mac navigation from a shared route table, including path/query props, destinations with independent histories, back/forward, deep links, not-found screens and restoration. An open sheet handles Back before the underlying route. Unsupported router constructs receive diagnostics.
- Add Mac adapters across layout, forms, choices, feedback, overlays, navigation, lists, charts, images and date/time controls. Include responsive stacks, virtualized rows, drag/reorder, image viewing/cropping, file services, scheduling, tours and app-scoped notifications. Publish a per-component capability matrix in the CLI and EN/PT documentation; accepted props and explicit limits are distinct from complete renderer parity.
- Preserve numeric and textual choice identities across Mac selectors and navigation controls, including `0`, `1` and `"1"`. Add pointer preview to `MChart` on Web/Mac without changing the application's selection until an explicit action.
- Read literal project `defineTheme` modules without executing them. Apply scoped light/dark colors, spacing, typography, control sizes, radii, elevation and motion across generated controls while preserving state when themes change.
- Extend JoltSwiftUI integration with explicit reveals, text/number effects, marquee and finite particles, plus owned motion surfaces, availability cleanup and timelines. Unsupported shape/continuous-particle contracts remain diagnosed with upstream tracking; generated apps retain reduced-motion and suspension behavior.
- Add preview-first `create-mavis --add-macos` adoption for Vue + Vite, Nuxt and NativeScript-Vue projects, configurable shared roots and existing-source validation. Package the compiler separately as `@getcortexlabs/mavis-compiler`, pinned by generated projects, instead of copying compiler internals. Keep platform facades aligned with renderer exports and isolate Nuxt stores per request.
- Add paired Vue/TSX conformance scenarios, offscreen Swift interaction checks, installed-tarball identity checks and adoption of the published RC.13 Directory starter. Accessibility parity remains a separate follow-up; adapter registration or successful compilation alone is not a guarantee of full parity.
- Fix dynamic Web popup geometry during Jolt transitions, avoid duplicate remote Combobox searches, and preserve Jolt-owned calendar selection paint through Vue updates. Keep Mac calendar decorations from intercepting clicks and theme shadows from changing control measurements.

- Upgrade Jolt to **0.1.0-rc.15** across renderer peers (`^0.1.0-rc.15`), development consumers, capabilities and CLI templates. Generated Mac apps pin `jolt-swift` 0.1.0-rc.15. Rebuild native applications after upgrading; RC.15 can execute eligible scroll bindings through compiled native sources. The optional `jolt-native` package is not required by these Mavis adapters.
- Add shared numeric graphs (`add`/`sub`/`mul`/`div`, bounds, trigonometry and velocity) through Jolt on Web and NativeScript. Springs can follow derived values; owned outputs release without destroying borrowed inputs. RC.15 exposes different paused-spring velocity semantics between Web and native, tracked in Jolt #508.
- Add bounded static removal exits to `useMavisListMotion` and region layout motion. Preserve pending-operation ownership through cancellation, reinsertion and reentrant teardown; unsupported snapshots settle immediately.
- Move fixed-height `MVirtualList` updates to Jolt `listChanges`, preserving stable keys, viewport anchors and drafts while explicitly cancelling recycled-row motion. `animated=false` disables transitions. Generated Mac apps reject this new option rather than silently ignoring it.
- Honor automatic/fallback execution in native and section scroll links, report the actual selected backend, refresh native sources in place and release replaced mappings. Section resize no longer retakes channels that an application animation has already claimed.
- Track remaining acceptance in #139, #193, #185 and #262. New Mac scroll/header and scalar-expression generation stay in #236 and #354; the RC.15 pin does not remove unsupported-feature diagnostics.
- JoltSwiftUI keeps its motion definitions in code, so a generated Mac app no longer carries a Jolt resource bundle.
- Remove the Android workaround that stopped a path still in flight before an immediate `set`. Jolt 0.1.0-rc.14 fixes the stale translation itself.
- Drag `MKanban` cards through Jolt drop zones on the Web and NativeScript. Only the handle starts a drag, a gap shows the insertion point while the card stays under the pointer, the 60px/DIP below a column still counts as that column, and a column at capacity or a release outside every column sends the card back. Escape, scrolling, a window that loses focus, a suspended app and a locked board cancel and return it. Ordering, capacity, controlled commits and the keyboard, menu and button alternatives are unchanged.
- `MKanban` no longer animates its container when the board's height changes; `animated` now controls the settling of a released card. On the Web a pointer drag is unavailable while an ancestor of the board is transformed; the alternatives keep working.
- Fix `MKanban` on iOS giving every card of a column the height of the whole column until the first change.

## 0.1.0-rc.13 — 2026-11-11

Coordinate the four Mavis packages at `0.1.0-rc.13` and require Jolt **0.1.0-rc.13**. This remains a prerelease.

- Read the effective reduced-motion preference of the region's Jolt runtime in the Web owners that watched the system setting themselves: `MChart`, the animated divider of `MResizablePanels` and `MImageCompare`, `MMarquee` and the dashboard backgrounds. `configureMavisWebMotion(region, { reducedMotion })` in `@getcortexlabs/mavis-web/experimental` gives a region its own policy (`user`, `always` or `never`); two regions stay independent and a change settles an update in flight.
- Let the creator combine Web, Native (iOS and Android through NativeScript) and Mac in any combination: `--targets web,native,macos` and a multi-select in the wizard. `--target mobile|web|both|macos` keeps working. Projects record `targets` in `mavis.config.json` schema 2; doctor and the audit still read schema 1.
- With Mac, shared screens are TSX in `shared/` and the compiler writes each selected target: `apps/web` (Vue + Vite), `apps/mobile` (NativeScript-Vue) and `apps/macos` (SwiftUI). Root scripts generate first and then run the host (`dev:web`, `ios`, `android`, `macos`, `build`). npm, pnpm and Yarn work for every combination.
- Generate NativeScript Vue from the same sources: no DOM attributes or hardware-key handlers, the same Mavis components, and rows that keep focus and the text selection when the list reorders. The conformance corpus now also runs on an iOS simulator and an Android emulator.
- Run motion through Jolt on the Mac with JoltSwiftUI (`jolt-swift` 0.1.0-rc.13, a small standalone package): buttons press with `joltMotion`, `<Show animate>` uses `JoltPresence` and `<For animate>` uses `joltLayout`. Web and Native use the Mavis reveal and keyed layout regions. Reduce Motion is respected everywhere. The Mac build copies Jolt's resources into the app.
- Grow the experimental macOS starter's compiler beyond one screen: shared components in `shared/*.lite.tsx` with typed properties and callbacks, record types in `shared/*.ts`, `useStore` state (strings, numbers, booleans, unions, records, arrays), getters, actions with parameters and statements, `Show`/`else` and keyed `For`. Sources are type-checked with TypeScript and rejected with `file:line:column` outside the supported subset.
- Generate Vue and SwiftUI with a Mavis-owned emitter instead of Mitosis's generators, which produced invalid Swift and renamed Vue code on name collisions for these constructs. Mitosis's component format stays; the package is no longer installed. SwiftUI output keeps JavaScript number semantics and text, UTF-16 `length`, and JavaScript `trim`, `splice`, `slice` and `Math.round`.
- Check six fixtures in `test/portable` step by step in the generated Vue (Chromium, WebKit) and the generated SwiftUI app (XCUITest on macOS).
- Add forms to the macOS starter's compiler: `MInput`, `MCheckbox` (with `indeterminate`) and `MSelect` with a value and a change handler, field messages, `onSubmit` on Return and `onEscape`, and `useRef<MavisFieldRef>` so actions can focus or blur a field. macOS uses `TextField`, `SecureField`, `TextEditor`, a checkbox `Toggle` and a menu `Picker`.
- Add list editing to the same compiler: `toSorted`, `list[index]`, string comparisons, narrowing in ternaries, record spreads without an explicit type, handlers that ignore trailing arguments, and arrow keys on a labeled stack. Rows keep focus and the text selection when the list reorders, on the Web too, where the generated list moves the focused row with `moveBefore` or restores focus.
- Check a task form and a filterable task list as two more conformance sessions, with typing, keys, focus and field values compared on all three targets.
- Follow the pointer on NativeScript through Jolt's native hover input, replacing the static fallback, and expose `presence` (1 while a hovering pointer is inside the region) and `available` on `pointerFollow` in both renderers. Touch is not hover; an iPhone, or a device with no mouse, keeps the resting values without a platform branch in the recipe. Afterglow leans its card from `presence` with the same shared recipe on the Web, iOS and Android.
- Move a surface along a path, around the X and Y axes, and with its shadow. `motionPath()` describes lines, quadratic and cubic curves with bounds and an end pose known up front; `surface.animate({ path, orient })` owns `x` and `y` (and `rotate` when oriented). `rotateX` and `rotateY` join `animate`, `set` and `bind`, projected by `MBox :perspective` on the parent. `shadowOpacity`, `shadowRadius`, `shadowOffsetX` and `shadowOffsetY` animate one existing shadow where `supports('shadow')` is true (Web and iOS), with `elevationMotion()` reading a theme elevation as those channels; Android keeps the static shadow.
- Keep a shadow that application motion animated on an `MCard` when the card renders again, on the Web and on NativeScript, until the card's declared elevation changes.
- Reject a motion request before the running motion is replaced: a path together with `x` or `y`, an oriented path with `rotate`, a path that did not come from `motionPath()`, an unknown property, a value that is not finite, or a shadow channel where the surface has no shadow that can move.
- Resolve the creator's choices from one versioned catalog: targets, frameworks, authoring, Web hosts and rendering, examples, pins and the tools a project needs. `--capabilities` prints it (`--json` for tools) with how each combination has been validated: published, published as an experiment, or only in the repository. The wizard, the flags, doctor and the CI matrix read the same catalog, and frameworks and hosts that are not built yet come from `targetCapabilities` in core with their tracking issues.
- Reject choices that cannot be created with the reason, the tracking issue for planned ones and the available alternatives, before any file is written and without changing a choice. `--familiar` records what a developer already knows as advice only.
- Record each app's toolkit, framework, host and rendering in `mavis.config.json` (`apps`), with `mode` and `execution` next to `authoring`. Configurations from earlier creators are migrated when read; doctor reports the project's configuration and its status.
- Add `create-mavis --example tasks` for any combination with Mac: a small task manager written once in `shared/` (list beside its detail, a form with validation, filters with counts, live edits, reorder, delete, empty states, keyboard shortcuts and motion through Jolt) and generated for the Web, iOS and Android through NativeScript, and the Mac. The wizard offers it when Mac is selected. `portability.entry` in `mavis.config.json` names the screen every app opens.
- Add `MGrid`, `MCard` and button shortcuts to the shared-source compiler. `MGrid` fits as many equal columns as `minColumnWidth` allows, up to `columns`, and reads cell by cell for assistive technology; `MCard` is the theme's card and, with `onClick` and a `label`, one button that presses through Jolt; `shortcut="mod+k"` on an `MButton` is Command on the Mac and Control or Command on the Web. An animated `Show` can sit in a card.
- Replay the Tasks example's own sources as one more conformance session on the Web, the Mac, an iOS simulator and an Android emulator, comparing the rows' accessible names with texts, fields and focus. The macOS harness now scrolls controls into view, and CI keeps its recordings.
- Fix generated Mac text fields not taking focus from a click on their middle line: the decorative border was hit-testable, which showed on two-row multiline fields.
- Fix generated Vue failing `vue-tsc` when an expression used `&&` or quotes inside a template attribute, or when an `MSelect` handler took the choice. Expressions carry no HTML entities, and choices reach handlers as strings.
- Fix a multiline Web `MInput` in a container whose width changes with its layout, such as a grid going from two columns to one, logging `ResizeObserver loop completed with undelivered notifications` in Safari when its text wrapped again.
- Fix a labelled `MCard` that only shows something not being read as one element: with an `accessibilityLabel` and no action, the card is now one accessible element on NativeScript (its content hidden from assistive technology) and `role="img"` on the Web. An explicit `accessible` attribute or `role` still decides.
- Fix Web components that animate their message, such as `MInput` and `MPinInput`, logging `Targets must be mounted HTML elements` when the message disappeared while its text changed, for example an error that clears as you type.
- Upgrade Jolt to **0.1.0-rc.13** across renderer peers (`^0.1.0-rc.13`), development consumers, capabilities and CLI templates. Rebuild native applications after upgrading. The experimental sensor snapshot `backend` can now report `replay` while Jolt plays synthetic samples; it never means hardware is available.
- Fix Web Combobox, Popover, Tooltip, Dialog and Toast leaving their closing element in the page when the component unmounted during its exit animation, for example a combobox popup inside a Sheet that closes right after it.

## 0.1.0-rc.12.2 — 2026-11-08

Coordinate the four Mavis packages at `0.1.0-rc.12.2`; retain Jolt **0.1.0-rc.12.1**. This remains a prerelease.

- Add opt-in `create-mavis --target macos`: a basic `Welcome.lite.tsx` source generates Vue/Vite and native SwiftUI through pinned Mitosis **0.14.2**. Build and open a local macOS app with the generated `macos` script.
- Bound the experiment to MColumn, MRow, MText and MButton, selected theme tokens, literal local state and simple assignment/increment actions. Reject unsupported source instead of silently omitting behavior. Existing Vue screens are not automatically converted; this is not a complete SwiftUI Mavis renderer.
- Include npm/pnpm/Yarn instructions, explicit wizard/doctor support, EN/PT documentation and packed-creator checks. Mitosis is a development dependency of this opt-in starter only. Existing Vue/Vite, Nuxt and NativeScript templates retain their behavior.
- Native button feedback uses SwiftUI with Reduce Motion. Jolt remains the Web motion engine; no Jolt macOS adapter is claimed. Signing, distribution, navigation, asynchronous services and the other Mavis components remain outside this first experiment.

## 0.1.0-rc.12.1 — 2026-11-07

All four Mavis packages use `0.1.0-rc.12.1`, with **Jolt 0.1.0-rc.12.1** pinned in consumers and CLI presets. Keep core, renderers and creator aligned. Rebuild native applications after upgrading. This remains a prerelease; npm `rc` and `latest` target this release and `alpha` remains on alpha.11.

- Upgrade Jolt to **0.1.0-rc.12.1** across renderer peers, locks, development consumers, capabilities and CLI templates. Rebuild native applications after upgrading. This dependency update preserves the existing Mavis API; optional Jolt audio, rigs and other new APIs are not automatically exposed by Mavis.

- Add `MTreeSelect`, `MMasonry`, `MHeatmap`, `MImageCropper`, `MScheduler` and `MNotificationCenter` with shared Vue contracts and Web/NativeScript renderers. Jolt handles layout, color and crop settling where useful, with animation controls and reduced motion.
- Add real PNG/JPEG cropping and export, including native EXIF orientation, temporary-file disposal and stale-source cleanup. Scheduler edits preserve instants and use platform timezone formatters with explicit handling of missing/repeated DST hours.
- Add six bilingual demos, API references and release-specific New badges, plus SSR/SSG, browser accessibility, native interaction and exported-pixel checks. The shared catalog now contains 92 components.

## 0.1.0-rc.12 — 2026-11-06

All four Mavis packages use `0.1.0-rc.12`, with **Jolt 0.1.0-rc.11.1** pinned in development consumers and CLI presets and required by the renderers. Reinstall dependencies and rebuild native apps after upgrading. The optional jolt-native package is not required by Mavis. This remains a prerelease.

- Add **MKanban**, **MDonutChart**, **MSparkline**, **MGradientBackground**, **MParticleField** and **MConfetti** for shared Vue + Vite, Nuxt and NativeScript screens. The catalog reaches **86 components**.
- Keep Kanban moves controlled, preserve filtered cards and enforce column capacity. Add accessible move/reorder alternatives and Jolt drag presentation, settling and layout.
- Draw accessible donut distributions and compact charts through shared Jolt shapes. Provide opt-in animated backgrounds, bounded particle fields and explicit finite celebrations with lifecycle/reduced-motion handling.
- Load catalog demonstrations individually so opening a simple component does not download unrelated showcase photography. Include EN/PT references and release-specific New badges.

- Add **MColorPicker**, **MSwipeDeck**, **MGauge**, **MTour** (with **MTourTarget**), **MTransferList** and **MMarquee** with shared Web/native contracts, optional expressive motion and EN/PT examples.
- Use Jolt for color preview gradients, continuous deck dragging and settling, gauge arc interpolation, anchored tour presentation, transfer layout changes and opt-in marquee playback. Preserve controlled state and canonical accessible values; reduced motion keeps content readable.
- Add custom Popover anchors for retained tour content, restore launch focus without stealing outside-click focus, and follow native ancestor scrolling for those anchors.
- Keep core refresh types usable without DOM dependencies while preserving Web fetch compatibility. Derive documentation gallery category counts from the catalog.

- Add **MCollapsibleHeader**, **MRefreshControl**, **MComposer**, **MSpeedDial**, **MPinInput** and **MAnimatedText** for Vue + Vite, Nuxt and NativeScript, with Jolt-owned motion, controlled state and bilingual interactive documentation.
- Keep scroll/header regions inside an existing screen, cancel stale refresh commits, preserve multiline drafts, restore action focus and retain one real PIN editor. Numeric normalization works without native ICU support.
- Align the CLI portability/import migration inventory with every shared component, including the previously missing collection and interaction components.
- Track responsive geometry for declared Web motion surfaces so resizing an animated image does not interrupt Carousel replacement in WebKit.
- Keep generated Web projects on Vue's matching runtime-core and deduplicate shared Nuxt imports to preserve theme context with Yarn.
- Mark the eighteen new components and updated Popover, Carousel and Image as RC.12 changes; preserve previous release history.
- Upgrade Jolt from RC.11 to RC.11.1 across peers, locks, examples and generated projects. This dependency update does not expose additional Jolt APIs through Mavis.
- Wait for responsive Forma geometry before measuring overflow in browser validation.

## 0.1.0-rc.11.1 — 2026-11-06

Mavis moves from alpha to the **rc** channel. All four Mavis packages use `0.1.0-rc.11.1`; Jolt remains at **0.1.0-rc.11**. This is a prerelease, with the documented platform and accessibility limits still applying. The npm `rc` and `latest` tags target this release; `alpha` stays on alpha.11. Keep core, renderers and the project creator on the same version.

- Add six shared components for Vue + Vite, Nuxt and NativeScript iOS/Android: **MImageViewer**, **MSortableList**, **MSwipeActions**, **MNumberFlow**, **MResizablePanels** and **MImageCompare**. Include controlled state, keyboard alternatives, native handlers, reduced-motion behavior and bilingual examples.
- Use Jolt connected presentation and zoom/pan in ImageViewer, keyed reorder and edge scrolling in SortableList, drag/settling in SwipeActions, rolling digits in NumberFlow, and continuous values for resizing and image comparison. Native numbers use system formatters when Intl is unavailable. SortableList mounts all rows; ImageViewer transitions stay within one page/window.
- Extend Jolt motion across 40 existing components: moving selection indicators, carousel drag/snap, calendar selection, keyed collections, chart geometry interpolation, form feedback and cancelable overlay presentation. Preserve canonical editor values and accessible data while visuals animate; reduced motion settles spatial changes immediately. Static utilities and existing CSS loading effects retain their behavior.
- Fix Tooltip hydration, carousel viewport movement on focus, initial responsive Grid measurement, and indicator alignment after reorder/resize/direction changes. Release observers and motion resources on deactivation or disposal.
- Add **Atlas**, a responsive shared travel-planner showcase with destination discovery, itinerary editing and budget charts. Refresh the default CLI Welcome screen with projects, milestones and draft persistence; Atlas remains a separate catalog example.
- Refresh the VitePress pearl/raspberry presentation while retaining the original Mavis artwork. The catalog now has **68 components**, with six New and 40 Updated badges tied to this release.
- Reuse CI build artifacts, shard browser checks and run focused deployment smoke tests. Preserve the full release matrix; update catalog keyboard checks to follow actual card order.

## 0.1.0-alpha.11 — 2026-11-05

Eleventh experimental release, using **Jolt 0.1.0-rc.11**. Keep core, renderers and the project creator at `0.1.0-alpha.11`. Generated projects pin the same versions. Rebuild native apps after upgrading Jolt.

- Add MDataTable, MCarousel, MRangeSlider, MCalendar, MRating and MTreeView for Vue Web (Vite/Nuxt) and NativeScript iOS/Android, with controlled state, shared contracts, bilingual references and interactive catalog examples.
- Use Jolt for carousel entry, tree expansion, selection feedback and native range-handle feedback. Respect reduced motion and retain explicit keyboard/assistive controls.
- Upgrade Jolt to **0.1.0-rc.11** in renderer peers, development consumers and CLI presets. Rebuild native apps to include the updated helpers. The optional jolt-native package is not required by this batch.
- Standalone calendars do not steal focus, share civil-date arithmetic with date pickers and reject intervals spanning unavailable dates.
- Add MCommandPalette, MNavigationRail, MBreadcrumb, MTooltip and MTimeline with shared contracts, application-owned navigation, keyboard/focus behavior and native alternatives.
- Add MChart for categorical lines and grouped bars: stable category/series keys, signed domains, missing-value gaps, controlled selection/legend visibility and a textual data alternative. Web uses SVG and NativeScript uses native shapes. Initial limits: 100 categories/eight series; zoom, stacking, streaming and per-value morphing are not included.
- Expand the bilingual catalog to 62 components, with categories and release badges, searchable gallery and adjustable live previews. Redesign the VitePress home around the original Mavis artwork, real component interactions, an exportable theme studio, showcases and labelled native recordings.
- Correct reduced-motion documentation styles so they do not impose CSS transitions on Jolt-owned surfaces.
- Declare webpack and webpack-cli directly in native CLI templates so clean Yarn installs can run bundle commands. Stabilize creator CI with the matching official Playwright image.

## 0.1.0-alpha.10 — 2026-11-03

Tenth experimental release, using **Jolt 0.1.0-rc.10**. Keep all four Mavis packages at `0.1.0-alpha.10`; generated projects pin the same release. Existing application sources are preserved when adding another host.

- Add `MPlatform` and `useMavisPlatform()` for intentional Web/native/iOS/Android content, with lazy slots and request-safe SSR identity.
- Add `create-mavis --add-native` and `--add-web` for existing Vue + Vite, Nuxt and NativeScript applications, with isolated dependencies, existing-screen imports, dry-run/JSON plans, package-manager detection and conflict checks.
- Fix valid TypeScript being parsed as TSX by the portability auditor; respect file extensions and Vue script languages while retaining real diagnostics.
- Add shared keyed list layout animation through Jolt and motion regions on rows/columns; add section-relative vertical scroll motion with automatic geometry updates and cleanup.
- Add a shared navigation transition policy and Vue Router/Nuxt/NativeScript adapters, preserving router guards/history, cancellation, native back ownership and Web focus restoration.
- Update generated `#mavis` facades with the new components and shared platform/list composables.

- Add shared `MPopover` and `MMenu` with anchored placement, controlled visibility, dismissal and focus restoration; Web menus add keyboard traversal and typeahead.
- Add `MAppBar` and `MTabBar` using application-owned navigation. TabBar follows the confirmed route and retains native Web link behavior.
- Add `MTimePicker` with localized 12/24-hour drafts, canonical `HH:mm`, inclusive bounds, minute intervals and provisional picker selection. Native uses system time controls; Web keeps labeled selects in the same Sheet. Time-only values do not imply a timezone or an instant.
- Add `MVirtualList` with stable typed item keys, fixed row/viewport heights, bounded Web rendering, native cell recycling and a public scroll handle.
- Add six bilingual catalog demos/references, browser interaction checks, packed-consumer type coverage and the opt-in native collection probe. These components are included in alpha.10.

## 0.1.0-alpha.9 — 2026-11-03

Ninth experimental release, using **Jolt 0.1.0-rc.10**. Keep core, renderers and the project creator at `0.1.0-alpha.9`. Templates pin alpha.9/RC.10. Regenerate a starter or apply the documented changes to existing projects; updating the CLI does not rewrite their source files.

- Add typed `#mavis` imports and app-owned router navigation shared by Vue + Vite SPA, Nuxt SSR/SSG and NativeScript iOS/Android. The directory example shares search, details and editing screens with host-owned persistence and retained drafts.
- Add portability diagnostics and safe named-import migration previews; arbitrary HTML, CSS and device code still require adaptation.
- Restore Web Sheet focus after native dialog close with explicit return-focus targets. Stabilize responsive Stack/Grid measurement and add shared MGrid with token spacing.
- Complete Web Image responsive attributes and stale-load guards. Add services-only installation, selective components and optional Web SVG icons without the default font.
- Align calendar actions within date editors. Add strict localized date entry while preserving ISO models, and explicit-timezone formatting/conversion helpers for Web, iOS and Android.
- Integrate basic and directory examples into the setup wizard, summary and next steps for npm, pnpm and Yarn. Preserve portability/migration commands and validate both examples across all five presets and three managers.

- Refresh the project creator with arrow-key choices, inline name validation, back navigation, a project summary and concise next steps.
- Add npm, pnpm and Yarn selection throughout installation, generated scripts, documentation and prerequisite checks. Shared projects keep Web and NativeScript dependencies separate with manager-specific configuration.
- Fix native starter startup by mounting Welcome directly inside Frame; MScreen already owns its Page, so a second Page wrapper caused a runtime crash.

## 0.1.0-alpha.8 — 2026-11-03

Eighth experimental release, using **Jolt 0.1.0-rc.10**. Keep all four Mavis packages at `0.1.0-alpha.8` and rebuild native apps after upgrading. The project creator pins alpha.8/RC.10; the optional `jolt-native` plugin is not required by these integrations.

- Add experimental shared gradients, shimmer/loaders, text entrances, rolling counters and circular visibility, with explicit platform support and reduced-motion cleanup.
- Add retained scroll headers, anchor preservation, guarded refresh and retained reorder through Jolt, including shared Lustre and Current showcases.
- Add scoped particles/confetti, blur, shape morphing, image effects, symbol effects, keyboard following and bounded circle physics. Image dissolves preserve the application model on cancellation or stale results.
- Add finite gravity, opt-in haptics and scoped sensor values, plus shared Prism, Orbit and Field recipes. Permission and availability remain explicit; unsupported platforms retain documented fallbacks.
- Move Web Sheet to Jolt bottomSheet, add opt-in interactive Dialog, and preserve controlled closure, form focus and moving Combobox positioning.
- Add Web Passage navigation and Gallery glass, zoom/dismiss and keyed return across pagination, reordering and deletion, with focus fallback.
- Pin the official Jolt registry package and remove temporary source-candidate preparation from builds, CI and package consumers.
- Native Frame navigation, native glass, physical sensor/haptic verification and a complete assistive-technology audit remain outside this release. Web APIs remain experimental; Android liquid, system symbols and loading/circular effects retain their documented limitations.

## 0.1.0-alpha.7 — 2026-11-02

Seventh experimental release, using Jolt **0.1.0-rc.9**. Keep all Mavis packages at `0.1.0-alpha.7` and rebuild native apps after upgrading Jolt. The project creator pins the same versions.

- Add shared NumberInput, local searchable MultiSelect and Image with reserved geometry, plus the bilingual Forma showcase.
- Animate choice paint through Jolt, expose experimental hex-color mappings and radius/width bindings, and verify Accordion intrinsic sizing through Reveal.
- Scope native Switch/Radio touch observers to the loaded view and distinguish control/press ownership in performance reports.
- Preserve the shared drag release callback (`velocityX`/`velocityY`) when adapting Jolt RC.9 Web velocity vectors.
- Keep existing Web scroll-size observations across content mutations, preventing resize notification loops in WebKit.
- Keep Afterglow shared-layout destinations stable while their children retain pointer and press motion.
- Upgrade dependency locks, renderer peer minimums, capabilities and generated projects to Jolt RC.9, including its native retained-paint and Web spring fixes.
- The new Jolt gesture, zoom, nested-scroll, header/refresh and reorder integrations remain separate Mavis work (#234–#237).

## 0.1.0-alpha.6 — 2026-11-02

Sixth experimental release, using Jolt **0.1.0-rc.8**. Existing Mavis alpha.5 installations do not gain the Mavis APIs listed here just by upgrading Jolt. Rebuild native apps after dependency changes.

- Add the five-preset project creator, responsive and routed composition, public theme/motion tokens, controlled date drafts, labelled separators, catalog translations and bundled native icon selection.
- Integrate Reveal intrinsic height, shared scalar playback/progress, sequences, timelines, named states and decay, composing with component press.
- Defer Vue/Nuxt surfaces and regions until real DOM insertion through Jolt's lifecycle adapter. Add scoped Web HTML/SVG, keyed item entrances and horizontal LTR/RTL scroll demonstrations.
- Adopt Jolt's paused native replacement fix; validate on Android/iOS and packed Nuxt SSR/SSG consumers. Remove temporary upstream-commit preparation from builds and CI.
- Pin Jolt RC.8 in dependency locks, renderer peer minimums, capabilities and generated projects. The first published creator uses Mavis alpha.6 and Jolt RC.8.

## 0.1.0-alpha.5 — 2026-11-02

Fifth experimental release. It adds Nuxt SSR/static-generation support, shared date/form/file workflows and declared motion regions on Jolt RC.7. Keep all Mavis packages at `0.1.0-alpha.5`, install `@rafaelaugusto/jolt@0.1.0-rc.7`, and rebuild native applications.

- Add child interaction scopes, bounded pointer-follow, opt-in viewport entrances and shared-layout identities through declared Mavis regions. Independent application owners preserve component press and survive replacement/KeepAlive without duplicate resources (#205–#208).
- Add opt-in bounded ownership diagnostics with on-demand inspection and detached snapshots; native reports lifecycle counts without claiming browser channel telemetry (#209).
- Prevent Safari focus visibility adjustments from moving a clicked control before release inside an oversized tab panel.
- Keep Web Sheet/Select motion usable inside animated ancestors, with transactional cleanup and a static usable dialog when enhancement fails (#197).
- Add the shared Afterglow showcase, EN/PT integration guidance and reviewed Web/iOS/Android recordings.

- Add civil-date and date-range editors with themed calendars, explicit bounds, retained partial drafts and deterministic server snapshots (#199).
- Add form groups, actionable error summaries and host-owned cancellable validation, plus controlled steps and pagination with shared Gather recipes (#200, #202, #203).
- Add single-selection async Combobox with typed IDs, cancellation, retained selection, keyboard/IME handling and platform-owned result presentation (#201).
- Add Web/native document selection, temporary previews and application-owned upload progress, retry, cancellation and removal (#204). Native files use the platform document providers; upload transports and persistent/background access remain application responsibilities.

- Extract framework-free Box/Row/Column/Text/Button/Input contracts and a versioned capability manifest; both current Vue renderers retain their public API (#34).
- Preserve Input/textarea, Checkbox, Radio and Slider edits made before Vue hydration, including controlled parent rejection and editor identity (#195).
- Validate Nuxt 4.6.3 production SSR and a statically generated route with packed packages, deterministic appearance, isolated request data and client-owned motion (#157, #158, #196).
- Add bilingual Nuxt/architecture guides, generated contract tables and API/catalog/docs drift checks (#46).
- React/Next, streaming, edge deployment presets, portable compilation and SDUI are not added by this delivery.

## 0.1.0-alpha.4 — 2026-11-02

Fourth experimental release. It expands the NativeScript-Vue and Vue Web component catalog, improves forms and typography, and adds shared Jolt motion, continuous springs, drag/snap and scroll-driven animation. The API can change between alphas; pin exact versions.

### Upgrade from alpha.3

- Both renderers now require `@rafaelaugusto/jolt@0.1.0-rc.6` or a compatible later release. Web consumers install Jolt too, without NativeScript. Rebuild native applications after upgrading.
- Keep all installed Mavis packages at `0.1.0-alpha.4`; their internal core dependency is exact.
- Sheet requires a nonblank `title` or `accessibilityLabel`, including in component types. Button still defaults to `type="button"`; opt into HTML submit/reset behavior on Web.
- `@getcortexlabs/mavis-core/experimental` remains experimental. Motion values belong to one surface/presentation; scroll links are vertical and numeric mappings are bounded. See the [motion guide](https://mavis-ui.getcortexlabs.com/guide/motion) for ownership and platform limits.

### Added

- Selection and forms: `MSwitch`, `MCheckbox` with checked/mixed states, `MRadioGroup` and `MSelect`, with shared typed choices, labels, helper/error states and platform-specific input.
- Feedback and overlays: `MToast`, `MDialog`, `MSkeleton`, `MProgress` and `MAlert`, including queues, controlled decisions, loading, cancellation, failure and retry.
- Composition: `MTabs`, `MAvatar`, `MBadge`, `MListItem`, `MSeparator`, `MAccordion`, `MSegmentedControl`, `MChip` and `MEmptyState` for panels, identities, lists, filters and recovery.
- Theme font families, line rhythm, component defaults and elevation; scoped `MThemeProvider` and portable `MSpan` emphasis (#124, #126, #127).
- Named Input trailing actions that preserve editing focus/selection, including password visibility (#122); decorative Button leading/trailing slots (#125).
- Opt-in Tabs panel caching and application Toast queues that survive route changes (#128, #129).
- Shared Profile, Library, Team, Help Center, Atelier and Morrow showcases with component references and examples.

### Motion

- Shared press/Reveal definitions now execute with Jolt on NativeScript and Web. Live reduced motion settles spatial changes in both renderers; press owns an independent multiplicative layer (#32, #33, #100, #101).
- Experimental Button/Card surfaces support finite playback, input values, continuous spring followers, readonly `.to()` mappings and bindings. Disposal cascades to dependent resources and old handles cannot affect a replacement presentation (#102, #139).
- Responsive Web geometry observation and explicit refresh keep the pivot centered through resize, loading text and delayed fonts without restarting motion or press (#137).
- `MScreen.motionScroll` drives the same numeric recipe on both platforms. Web chooses ScrollTimeline or Jolt's scheduler; native uses the scroll adapter. Links respect reduced motion, partial channel interruption and source/target lifetimes (#188).
- One-axis drag/snap composes with entry, springs and press in the shared Kinetic showcase (#140). Field Guide demonstrates shared scroll motion and responsive geometry. Both include iOS, Android and Web recordings.
- Web Sheet playback and handle drag now use Jolt, preserving controlled dismissal/reopening, body scrolling, viewport changes, focus and cleanup (#141).

### Fixed

- Web Input forwards form attributes, ARIA and editing listeners to its editor; Button supports submit/reset. Browser Enter submission preserves component submit handlers and controlled reset values (#119, #120).
- Input `focus()` and `blur()` remain available in inferred component/template ref types on both renderers (#121). Trailing action positioning no longer overwrites a Jolt-owned transform during parent updates.
- Short choice labels retain their word width in constrained Web layouts; native choice labels contribute to intrinsic sizing (#123).
- Sheet rejects blank names and uses a trimmed title/label fallback (#130). Native Sheet reserves its handle/header above the scroll viewport so the final option stays reachable.
- Native percentage widths use the parent's content area, excluding padding and borders. Explicit widths inside a Column or Card keep their size; auto widths fill the available space (#93).
- Native press release, disable, theme refresh and cleanup preserve the application's current scale instead of restoring the scale captured at installation (#100).
- iOS Text, Button and Input follow the system Dynamic Type curve for their text style. Headings grow less than body text, while explicit min/max accessibility scales remain respected (#72).
- Android Input defers focus styling until touch dispatch finishes, avoiding the first-tap focus problem. Native Sheet safe-area coverage is corrected on iOS.

### Validation and limits

- 267 unit/SSR tests and 281 Chromium/WebKit cases passed, with five intentional browser skips. Library/docs builds, formatting and strict template types passed.
- Jolt RC.6 was exercised in full iOS/Android builds and 32 native presentation/lifecycle checks per platform. Clean Web/SSR, NativeScript Webpack and NativeScript Vite consumers and installed-package browser interactions are covered by the release checks.
- Motion recordings use simulator/emulator and browser input. Native automated touch/lifecycle probes include synthetic dispatch; this release does not establish physical-device performance or a complete assistive-technology audit.
- SSR consumer checks cover rendering. Nuxt/Next integrations, portable authorship, new framework adapters and server-driven UI remain roadmap work; they are not included in this release.
- Native runtime baselines remain Core 9.1.3, NativeScript-Vue 3.1.3, Android 9.1.1 and iOS 9.1.0. Web consumers use Vue 3.5.42 and Vite 6.4.5; the native Vite consumer uses `@nativescript/vite` 8.0.21. Device/IME coverage and the VoiceOver status-insertion case (#54) remain incomplete.

## 0.1.0-alpha.3 — 2026-10-31

Third experimental release. It adds the Sheet and keyboard dismissal in Screen, makes nested native layouts measure in linear time, and fixes the style patch that reset plain attributes on re-render. Pin exact versions; the API can still change between alpha versions.

### Performance

- The native layout adapters remember the last measurement of each Mavis layout, label and button while nothing in its subtree requests layout, and answer repeated or exact-for-the-same-size requests from that record (#56). Core and the flex adapters measured nested containers again on every pass, so leaves were measured an exponential number of times; the memo keeps that linear. The Java adapter also stops forcing child layout on Mavis containers. Measurements before and after are recorded in `test/performance/baseline`.

### Fixed

- Row, Column, Box, Card and Reveal no longer write padding, radius, width, height and background keys for props that were not given (#65). The style patch of a re-render used to reset a plain attribute such as `paddingTop` or `borderRadius` set on the element, so a status badge lost its pill shape when its status changed; on the Web the host's CSS now keeps applying for the same keys.

### Added

- `MScreen` puts the software keyboard away on a tap outside the editor and, when it scrolls, on a drag towards the keyboard (#61). On NativeScript the page container observes the touches without consuming them, so buttons, cards and sheets keep receiving them; a touch that starts on an editor keeps the keyboard. On the Web the browser already blurs on a tap outside, and Screen adds the drag dismissal. `dismissKeyboard=false` keeps the keyboard, for example in a message composer.
- `MSheet` presents content and actions in a layer above the screen on both renderers, controlled by `v-model:open` and reporting every close with a reason (`button`, `backdrop`, `escape`, `back`, `swipe` or `program`) (#29). On NativeScript the panel is an in-page bottom sheet driven by Jolt inside an `MScreen`, with a drag handle, content or full-height snap, scrim, keyboard following and Android back; `createMavis` accepts `claimSystemBack` so a router such as vue-router-ns hands the back press to an open sheet first. On the Web it is a modal `<dialog>` with contained focus, Escape, scrim click and a CSS entrance that respects reduced motion. The catalog, docs and template types include the new component.

### Tested toolchains

Same as the second alpha, with the API 36 emulator available again for the layout, performance and keyboard checks (a temporary AVD created with the Google Play arm64 image) and the iOS 26.2 simulator for everything; no physical device this time. Jolt stays at 0.1.0-rc.1 as the peer dependency; the Sheet uses its bottom sheet, present since beta.17. With vue-router-ns, pass `claimSystemBack` to `createMavis` so Android back reaches an open sheet first.

## 0.1.0-alpha.2 — 2026-10-31

Second experimental release. It adds icons and system appearance and fixes the two issues reported by the first app built on the alpha. Pin exact versions; the API can still change between alpha versions.

### Added

- `MButton` takes `icon` and `trailingIcon`, rendered from the bundled Lucide font beside the text in both renderers; an icon-only button requires `accessibilityLabel`. `MInput` draws `icon` and `trailingIcon` inside the editor box, muted or `danger` with an error, with the editor padding adjusted (#60).
- `MIcon` renders the bundled Lucide icon font on NativeScript and Web, with `name`, `size` (sm/md/lg or a number), theme `tone` and an optional accessible `label`; without a label the icon is decorative (#30). The native package ships `fonts/lucide.ttf` to copy into the app's `fonts` folder, the Web stylesheet loads `fonts/lucide.woff2`, and `IconName` lists the 1998 canonical names of Lucide 1.65.0 (ISC). The catalog, docs and template types include the new component.
- `createMavis({ theme, darkTheme, appearance })` follows the device appearance by default on NativeScript and Web, with `appearance` and `setAppearance` on the theme context for explicit `light`/`dark` overrides or returning to `system` (#27). `setTheme` keeps working and pins the chosen theme. Listeners are released when the app unmounts; server rendering uses `theme` and is documented in the themes guide. The catalog apps follow the device and their switch cycles through the opposite appearance and back to the system.

### Fixed

- Platform-specific modules are imported without a file extension, so `@nativescript/vite` builds bundle the Mavis iOS and Android files instead of the shared Core fallbacks (#58). The package consumer checks now build a Vite app for both platforms.
- NativeScript Core views keep their requested or content height inside a Column on iOS and Android, even when the content exceeds a Screen without scrolling (#59). Children that set `flexShrink` themselves keep that value and shrink only on real overflow: the iOS and Android adapters now keep row gaps through Core's growth and shrink passes, which previously measured a Column shorter by the sum of its gaps.
- A Box without `height` measures its tallest layer instead of filling the available height; explicit heights and Row stretching still fill every layer (#59). Box now has its own native class on both platforms, including a Java source for Android.

### Documentation

- `@nativescript/vite` compiles hyphenated tags as native elements; write `MButton` and `MRow` there.

### Tested toolchains

Same as the first alpha, plus `@nativescript/vite` 8.0.21 with Vite 8.3.5 in the package consumer checks and a physical ASUS Z017DC on Android 8.0 for the appearance and icon checks; the API 36 emulator was unavailable for this release. The custom icon font requires copying `fonts/lucide.ttf` into the app's `fonts` folder.

## 0.1.0-alpha.1 — 2026-10-30

First experimental release for testing in real apps. API and behavior may change between alpha versions; pin exact versions and review updates before upgrading.

### Packages

- `@getcortexlabs/mavis`: NativeScript renderer, with Vue components under `/vue`.
- `@getcortexlabs/mavis-core`: shared themes, layout values and component contracts; optional Vue context under `/vue`.
- `@getcortexlabs/mavis-web`: Vue Web renderer, with required `style.css` import.

All three use `0.1.0-alpha.1`, the npm `alpha` tag and the MIT license. The earlier `@mavis-ui/*` names were local development names and were never published.

### Included

Screen, Row, Column, Box, Card, Text, Button, Input, Slider and Reveal; Mavis and Midnight themes; shared Vue props and global template types. The catalog and Showcase demonstrate shared screens between NativeScript and Web. Jolt is a required native peer; Web motion uses CSS while the Jolt Web backend is pending.

The native package includes Android Java sources and Gradle configuration, along with platform-specific JavaScript. No generated AAR, sample app, website artwork or diagnostic probe is included. Web styles include an explicit TypeScript declaration for strict side-effect imports.

### Tested toolchains

| Consumer         | Versions                                                            |
| ---------------- | ------------------------------------------------------------------- |
| Shared tooling   | Node 22.23.3, TypeScript 6.0.3, vue-tsc 3.3.13                      |
| NativeScript Vue | Core 9.1.3, NativeScript-Vue 3.1.3, Jolt 0.1.0-rc.1, webpack 5.0.39 |
| Native runtimes  | Android 9.1.1 / API 36 emulator; iOS 9.1.0 / iOS 26.2 simulator     |
| Vue Web          | Vue 3.5.42, Vite 6.4.5; Chromium and WebKit                         |

These are tested configurations, not a guarantee for every version allowed by peer ranges. Earlier component checks also exercised a physical iPhone 17 Pro on iOS 27.2 beta; the release packaging checks use simulators. See [consumer checks](test/package-consumers.md) and the existing native test guides for the validation boundaries.

### Known limitations

- **Native performance:** deep Row/Column trees and catalog startup have measured high costs. Keep initial compositions shallow. Optimization is tracked in [#56](https://github.com/getcortexlabs/mavis-ui/issues/56); this release does not fix it.
- **VoiceOver:** a newly inserted offscreen status can be skipped on the first cycle, although later controls remain reachable ([#54](https://github.com/getcortexlabs/mavis-ui/issues/54)). The earlier repeated-loading navigation block was fixed in #53.
- **Devices and input:** physical Android, low-end hardware, release-mode performance, CJK IMEs and floating keyboards are not fully validated ([#23](https://github.com/getcortexlabs/mavis-ui/issues/23)). Input remains experimental.
- **Screen:** one Screen per native page; Android hosts must use `adjustResize`. iOS keyboard adjustment covers docked keyboards. Arbitrary nested vertical scrolling is not supported. Web hosts using `viewport-fit=cover` own their CSS safe-area spacing.
- **Web motion:** no Jolt browser backend yet ([#32](https://github.com/getcortexlabs/mavis-ui/issues/32)). Native and Web share the component contract, not pixel-identical rendering or platform services.

Website artwork has separate attribution and unresolved permissions recorded in [ASSETS.md](ASSETS.md) and [#44](https://github.com/getcortexlabs/mavis-ui/issues/44). It is excluded from all npm packages.
