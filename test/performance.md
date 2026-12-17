# Performance measurements

Issue [#26](https://github.com/getcortexlabs/mavis-ui/issues/26) establishes a repeatable workload. It does not certify a frame rate or a maximum supported screen size. [#56](https://github.com/getcortexlabs/mavis-ui/issues/56) added a measurement memo to the native layout adapters; the recorded observations before and after it are in `performance/baseline`.

## Mavis 0.1.0 and Jolt 0.1.0

RC.27 uses Jolt RC.30. The same named-import harness builds each local tarball with Vue external, ES2022 and the Mavis plugin. Measurements are JavaScript bytes (gzip 9 / Brotli 6) summed once per emitted chunk. Opening counts the static closure of the sheet controller plus initial code. It excludes optional viewer zoom. Deferred includes every lazy chunk, including features a visitor might never use. Do not add opening to initial.

| Vite  | Scenario | Mavis |           Initial |          Deferred |           Opening |
| ----- | -------- | ----- | ----------------: | ----------------: | ----------------: |
| 8.3.5 | MSheet   | RC.27 |   46,506 / 44,492 |   70,670 / 68,352 |  101,490 / 97,816 |
| 8.3.5 | MSheet   | 0.1.0 |   47,497 / 45,385 |   71,706 / 69,309 |   80,628 / 77,379 |
| 8.3.5 | scroll   | RC.27 |   59,699 / 56,617 |   47,320 / 45,869 |   59,699 / 56,617 |
| 8.3.5 | scroll   | 0.1.0 |   57,472 / 54,432 |   47,600 / 46,137 |   57,472 / 54,432 |
| 8.3.5 | gestures | RC.27 |   46,649 / 44,631 |   70,588 / 68,287 |  101,550 / 97,880 |
| 8.3.5 | gestures | 0.1.0 |   47,635 / 45,505 |   71,625 / 69,235 |   80,683 / 77,413 |
| 8.3.5 | image    | RC.27 |   94,106 / 90,133 |   30,807 / 29,571 | 109,224 / 104,672 |
| 8.3.5 | image    | 0.1.0 |   52,034 / 49,671 |   82,863 / 79,841 |   87,781 / 84,073 |
| 8.3.5 | region   | RC.27 |   26,842 / 25,920 |             0 / 0 |                 — |
| 8.3.5 | region   | 0.1.0 |   27,338 / 26,307 |             0 / 0 |                 — |
| 8.3.5 | lazy     | RC.27 |   94,517 / 89,245 | 370,847 / 353,357 |                 — |
| 8.3.5 | lazy     | 0.1.0 |   95,977 / 90,524 | 374,126 / 356,552 |                 — |
| 8.3.5 | eager    | RC.27 | 365,480 / 339,580 |   30,943 / 29,811 |                 — |
| 8.3.5 | eager    | 0.1.0 | 370,023 / 343,606 |   29,969 / 28,860 |                 — |
| 6.4.5 | MSheet   | RC.27 |   46,510 / 44,411 |   73,167 / 70,807 |  103,300 / 99,487 |
| 6.4.5 | MSheet   | 0.1.0 |   47,124 / 44,783 |   74,802 / 72,296 |   81,612 / 78,097 |
| 6.4.5 | scroll   | RC.27 |   60,687 / 57,470 |   49,202 / 47,672 |   60,687 / 57,470 |
| 6.4.5 | scroll   | 0.1.0 |   58,714 / 55,367 |   49,521 / 47,979 |   58,714 / 55,367 |
| 6.4.5 | gestures | RC.27 |   46,660 / 44,492 |   73,100 / 70,726 |  103,369 / 99,471 |
| 6.4.5 | gestures | 0.1.0 |   47,259 / 44,996 |   74,708 / 72,194 |   81,655 / 78,206 |
| 6.4.5 | image    | RC.27 |   95,765 / 89,926 |   31,529 / 30,285 | 111,036 / 104,587 |
| 6.4.5 | image    | 0.1.0 |   51,086 / 48,585 |   86,046 / 82,879 |   87,865 / 83,957 |
| 6.4.5 | region   | RC.27 |   27,635 / 26,628 |             0 / 0 |                 — |
| 6.4.5 | region   | 0.1.0 |   28,080 / 27,060 |             0 / 0 |                 — |
| 6.4.5 | lazy     | RC.27 |   79,669 / 74,773 | 386,631 / 368,838 |                 — |
| 6.4.5 | lazy     | 0.1.0 |   80,330 / 75,381 | 391,429 / 373,521 |                 — |
| 6.4.5 | eager    | RC.27 | 348,916 / 309,807 |   32,520 / 31,201 |                 — |
| 6.4.5 | eager    | 0.1.0 | 351,585 / 312,216 |   31,702 / 30,460 |                 — |

Run `npm run release:pack`, `npm run release:check`, then `node scripts/component-costs.mjs`. The installed Vite 8 consumer checks every named component against [the recorded baseline](performance/components.json) and rejects new control dependencies or an earlier full engine. Use `--measure --vite6 --sheets artifacts/sheets6.json` for the comparison build. The gestures case creates an explicit relation, image imports both MSheet and MImageViewer, and region creates a motion region alongside MBox. The eager registry intentionally includes the engine.

The named viewer starts at 44,688 gzip bytes, down from 88,018. Its all-chunk cost rises from 106,649 to 117,341 bytes. The separate Vite 6 modular fixture includes application setup. Its full registry starts at 362,777 bytes and totals 392,829, up from 358,841 and 390,032. The extra calendar paging and divider gesture code raises the all-chunk limits for calendar, comparison and panels. Initial limits remain unchanged. The deck plus graph comes to 95,813 bytes with or without the plugin.

The built VitePress home requested 221,330 gzip bytes of JavaScript in the first 1.6 seconds of local Chromium navigation, compared with 657,345 for RC.27. Both builds included the playground. The home now starts its live iframe within 200 px of the viewport. Scrolling to it still loads the example. These are compressed response bodies, including prefetches, with external requests blocked.

### Native layout on phones

The catalog debug build used stable dependencies on both sides of the layout change. Each cell gives the median of five warm mounts in ms after one discarded mount. The slow-case guard skipped deeper baseline runs on Android. These figures isolate the width change and cannot be used to attribute the difference to a Jolt upgrade.

| Device                 | 4 cards, depth 0 |       Depth 2 |         Depth 4 |         Depth 6 |       64 flat |
| ---------------------- | ---------------: | ------------: | --------------: | --------------: | ------------: |
| POCO, Android 16       |      89.1 → 78.2 | 387.7 → 100.3 | skipped → 111.3 | skipped → 113.5 | 989.2 → 866.2 |
| iPhone XR, iOS 18.7.12 |      33.3 → 33.4 |     66.7 → 50 |      183 → 66.7 |  1,133.3 → 66.7 | 333.3 → 316.7 |

Both phones passed the eight layout geometry checks, recorded zero layout events in the idle window and had no remaining loaded cards, observers or retained touch handlers after teardown. This does not establish a frame rate or validate assistive speech. The large flat case still merits attention.

The same two phones ran the advanced catalog (26 checks each) and the screen controls probe (27 on Android and 28 on iOS). The probes exercise application code and host views. System input also switched tabs, skipping the disabled tab, on each device. On the XR the gallery paged, pinched to 172%, panned without paging, reset to 100% and paged again. The pinch used XCTest on the phone. No VoiceOver, TalkBack or Narrator speech is inferred from those tests.

### Runtime and motion audit

- Run `node scripts/check-jolt-compiler.mjs --browser` against the installed fixture for Vite 6 and 8. The report separates static WAAPI and haptics decisions from dynamic and timed paths.
- Use `MAVIS_SOAK_SECONDS=3600 node scripts/check-web-lifetime.mjs` for an hour of Chromium mount, close, KeepAlive, reopen, teardown and forced GC checks. CI runs a short cycle. A forced collection verifies reachability under that workload.
- The RC.18.4 inventory in #460 predates the sheet controller, relation-aware Web and native dividers, image crop gestures and controlled page turns. Keep date arithmetic, snap selection, model vetoes and scheduler collision policy in Mavis. Native tree exits depend on rafaelaugustos/jolt#710 via #547. Physical precision (#532), predictive back extensions (#454) and experimental host parity remain separate work.

## Published Jolt RC.30, 2026-12-17

Both runs use local Mavis tarballs. The first includes the earlier button, table and list optimizations on RC.29. The second includes the RC.30 integration and compact production diagnostics. The numbers are compressed JavaScript bytes with Vue external. They measure transfer size, without CSS or fonts. They do not measure startup latency.

| Entry                          | Initial RC.29 | Initial RC.30 | Total RC.29 | Total RC.30 |
| ------------------------------ | ------------: | ------------: | ----------: | ----------: |
| Deck with `mavisWeb()`, Vite 8 |        76,265 |        76,981 |     118,255 |      96,049 |
| Deck without plugin, Vite 8    |       100,977 |       101,680 |     117,572 |     118,753 |
| MImageCropper                  |        61,744 |        52,283 |     111,691 |     111,913 |
| MScheduler                     |        63,846 |        54,291 |     113,758 |     113,949 |
| MTimePicker                    |        63,292 |        62,928 |     135,518 |     129,082 |
| MCalendar                      |        60,785 |        60,446 |     106,356 |     105,312 |
| MSheet, automatic              |        46,946 |        47,205 |     118,632 |     118,606 |
| Lazy registry                  |        81,943 |        81,558 |     402,886 |     403,540 |
| Full registry                  |       360,822 |       358,841 |     390,303 |     390,032 |

For the two deck entries, Vite 8.3.5 counts startup plus the graph, once per chunk. The plugin path loads 17,093 graph-only and 1,975 shared bytes after startup. The 23,525 bytes exclusive to layout remain deferred. The synchronous fallback costs 1,181 more bytes with the graph. The remaining rows use Vite 6.4.5 and include every deferred chunk in the total. Small differences in chunk names can change the compressed total by a few bytes. The cropper and scheduler save over 9 KB each at startup by leaving the icon catalog out of their text actions. Total size grows slightly with the new gesture driver.

### Jolt RC.30 publicado

As duas medições usam pacotes locais da Mavis. A primeira já inclui as otimizações anteriores. As duas primeiras linhas contam a carga inicial e o grafo do deck no Vite 8.3.5. Com o plugin, o total caiu 22.206 bytes gzip. Sem ele, aumentou 1.181 bytes. As demais linhas usam Vite 6.4.5 e incluem todos os módulos adiados no total. O registro completo fica 468 bytes abaixo do teto. A tabela mede transferência de JavaScript, sem CSS, fontes ou Vue. O tempo de abertura precisa de uma medição separada.

## Direct list keys (#185, 2026-12-16)

Run `MAVIS_LIST_BENCH=1 npx vitest run test/virtual-list-native.spec.ts --maxWorkers=1 --minWorkers=1`. The fixture mounts the Vue NativeScript component against a four-cell ListView double and a synchronous list-change adapter. It passes a shallow array, updates only the label ten times with a Vue flush per edit, then reverses the data. Each number is the median of three fresh runs on the same Mac before and after this change. Timings include Vue work and depend on host load. Only key read counts gate the test.

|    Rows | Mount before → after (ms) | Ten labels before → after (ms) | Reverse before → after (ms) |
| ------: | ------------------------: | -----------------------------: | --------------------------: |
|   1,000 |               4.01 → 4.45 |                    2.38 → 1.80 |                 0.90 → 0.40 |
|  10,000 |               7.55 → 1.42 |                   12.85 → 0.46 |                 5.52 → 0.75 |
| 100,000 |              57.10 → 6.83 |                  148.50 → 0.48 |                68.72 → 9.54 |

For N rows the test saw key reads drop from 2N to N at mount, 10N to zero for the label updates and 3N to N for reversal. Real visible cells and Jolt may also read keys. The smallest mount took slightly longer. This test measures JavaScript work, independent of native rendering and frame rate.

The `virtualFeedCheck` catalog probe also loads fixed lists of 1,000, 10,000 and 100,000 items and jumps to the last key. At the last key the Android emulator retained 8, 8 and 4 labelled row views respectively. The iOS 27 simulator retained 8, 8 and 8. This is a count of mounted row contents, not total heap size. The same run includes a 10,000-post measured feed, editing and recycling, list remount, preset sliders and a non-dismissible sheet with three stops. The probe uses NativeScript events and platform view geometry. Physical-device timings, OS reader traversal and tactile output require separate checks.

### Web package cost for #185, #450 and #442

The two runs used the local tree immediately before and after this group of changes, with Jolt 0.1.0-rc.29. Run `node scripts/pack-release.mjs`, `npm run release:check` and `node scripts/check-modular-consumer.mjs` to measure installed packages. The script reports gzip bytes for the initial JavaScript and for the entire JavaScript graph including deferred chunks.

| Entry             | Initial JS before → after | All JS before → after |
| ----------------- | ------------------------: | --------------------: |
| MVirtualList      |           30,239 → 30,049 |       80,918 → 80,740 |
| MSheet            |           46,521 → 46,946 |     118,022 → 118,632 |
| Full registration |         360,836 → 360,822 |     390,138 → 390,303 |

The full stylesheet grew from 31,993 to 36,426 bytes minified, or 6,325 to 7,128 bytes with Node gzip, including the static styles moved out of render functions. The icon font was unchanged. The slider loads Web haptics on the first opted-in step. A static import also loaded the engine through the rating and cropping controls, pushing MCalendar and MImageCropper over their startup limits. With the deferred import they start at 60,785 and 61,744 bytes gzip respectively.

## Workload and clocks

`examples/catalog/shared/checks/performance` supplies the same Vue composition to NativeScript and Web. The fixture is included only in a performance build; the ordinary catalog has no performance route or driver.

- Mount four Cards at depths 0, 2, 4 and 6. Each additional depth wraps every Card in one Column and one Row, so depth 2 adds four layout containers per Card. Every Card contains a heading, paragraph and Button. The fixture keeps the available width constant apart from 2-unit padding at each added Column.
- Mount 8, 32 and 64 Cards without additional nesting. Each mount has one initial observation and five further observations, with the previous tree removed first.
- On 32 Cards, switch themes 20 times, alternate short/long paragraphs and button labels 20 times, and toggle Button loading 20 times.
- Send 30 Slider value changes through the renderer's control/event path and assert the resulting shared model. This measures event handling and updating, not finger-to-pixel latency.
- Perform ten Reveal toggles and ten press/release cycles. Native presses call the registered touch observers that invoke Jolt. Web uses real Playwright pointer input because a dispatched event cannot activate CSS `:active`.
- Remove 32 Cards; remove a Button during a press; navigate to Input reference, Profile and Focus six times each and return. Inspect the controls captured before each removal/back operation.
- Observe three 750 ms idle windows: before removal, after removal, and after navigation.

Native clocks use `System.nanoTime` or `CACurrentMediaTime`; Web uses `performance.now`. An update sample starts immediately before the action and ends after Vue's next tick and two animation-frame callbacks. The two callbacks deliberately include scheduling time (usually about 33 ms at 60 Hz). They are **not** GPU presentation timestamps. Native navigation samples also include the router's platform transition; compare them with the corresponding back samples before attributing all elapsed time to Mavis.

`bootstrap-to-frame` starts after importing dependencies and configuring the probe. It measures the fixture shell's application startup through two callbacks, excluding process launch and module loading. Mount samples measure actual component trees. The first route observation includes the route's first import in that process; it is not an OS cold-start benchmark.

`motion-frame-interval` records consecutive callback intervals during the Reveal/press sequence. This is a scheduling observation, not a compositor dropped-frame counter. Web `press-*` samples include Playwright transport, scrolling and pointer positioning and are excluded from timing comparisons.

On Android, `allocations` records approximate deltas of ART's `art.gc.bytes-allocated` outside the timed interval. This includes framework and probe allocations as well as Mavis; it is not retained heap size or allocation-site attribution. The runtime can report allocations in batches. See [Android's runtime-stat documentation](<https://developer.android.com/reference/android/os/Debug#getRuntimeStat(java.lang.String)>). The probe does not isolate the allocation cost of the adapter's parameter-snapshot arrays; #56 reduced how often they are created rather than removing them.

Native reports split `pressObservers` (callbacks registered by Mavis press feedback) from `controlObservers` (other touch callbacks). Both must reach zero after detach; the total `touchObservers` assertion remains mandatory. Switch/Radio install their control listeners on load and remove them on unload, including retained-page reload. A stored callback alone is not proof of a heap leak.

Reports inspect native loaded state, touch observers and restored scale, or detached DOM controls and their running animations. Idle checks inspect layout events or DOM mutations/animations and compare tree counts. These checks can catch active resources left by these operations. They do not prove that every JS/native object was garbage-collected, inspect every application listener, or replace a heap profiler. No forced GC is used.

## Run

Use Node 22.18 or newer. Build packages with `npm run build` first. Run one simulator/browser benchmark at a time, without concurrent builds. Keep device, OS, font size, viewport, motion preferences and build configuration unchanged for comparisons. Record temperature/power conditions when collecting release hardware baselines.

From `examples/catalog`:

```sh
ns build android --no-hmr --env.performanceCheck
ns build ios --emulator --no-hmr --env.performanceCheck
```

From the repository root, with `adb` on PATH:

```sh
node scripts/check-native-performance.mjs android ANDROID_SERIAL android-run
node scripts/check-native-performance.mjs ios IOS_SIMULATOR_UDID ios-run
```

For an already configured physical iPhone, build with `ns build ios --for-device --no-hmr --env.performanceCheck`, then use `ios-device` instead of `ios`. The runner uses the signed app in the build's `.xcarchive`; `MAVIS_DEVICE_APP` can select another signed `.app`. It installs and launches only `com.getcortexlabs.mavis.catalog` on the explicitly selected target. It does not change font, orientation, reader settings or other apps. An unlocked device may be required by iOS.

Web, in two terminals:

```sh
VITE_PERFORMANCE_CHECK=true npm run web:build
npm run preview --workspace mavis-catalog-web -- --strictPort
```

```sh
node scripts/check-web-performance.mjs web-run
```

The Web runner uses production bundles, Chromium and WebKit at 390 × 844, and saves browser versions and host CPU/architecture. Native builds in this protocol are debug builds. Results are under `artifacts/performance/RUN/`; runners validate sample counts and cleanup and fail on incomplete runs. Native results are also written incrementally to the app's `Documents/performance-check.json` (Android `files/performance-check.json`).

The complete catalog is a separate diagnostic because a slow navigation can otherwise consume the run timeout. Build native with `--env.performanceCheck=catalog`, or Web with `VITE_PERFORMANCE_CHECK=true VITE_PERFORMANCE_SUITE=catalog`. The same runner then records one catalog navigation. Set `MAVIS_PERFORMANCE_TIMEOUT=45` for a bounded native diagnostic (the default is 180 seconds); a timed-out native run stops only the selected catalog process. A timeout is a failed diagnostic, never a successful sample or a latency value. Rebuild normally and reinstall after testing to remove the probe.

## Limits and regression policy

The exploration guard skips deeper trees once the previous depth's five warm samples have a median above 250 ms. This is a conservative cutoff to avoid repeatedly blocking the UI for seconds; it is **not** an acceptable interaction budget. Skips remain visible in the report. They do not prevent the large, shallow-tree workloads from running.

```sh
node scripts/compare-performance.mjs CURRENT.json
node scripts/compare-performance.mjs CURRENT.json BASELINE.json
```

The comparison requires matching renderer, build, target type, model/OS, viewport/screen, browser version/host and relevant runtime versions. An updated browser or device needs a new baseline. For comparable measured operations, the regression limits are the larger of:

- Warm median: baseline × 1.25 or baseline + 50 ms.
- Sample p95: baseline × 1.50 or baseline + 50 ms.

For motion callback intervals, the absolute allowance is 4 ms instead of 50 ms, with the same relative factors: a shift from a 60 Hz cadence toward 30 Hz should trigger an alert. The 50 ms allowance for complete operations covers scheduler noise and a few callbacks in these short runs. A p95 over five warm mount/navigation samples is their maximum; it is not a population percentile estimate. A first-render sample has no reliable distribution and is reported without a regression gate. Web automation press timings are also informational. A newly skipped workload fails comparison.

Cleanup has no tolerance: captured controls must be detached/unloaded, press observers removed, scale restored, and observed idle work zero. The fixture tree must return to its previous count after navigation. A timing alert should be reproduced on the same target before concluding that library code regressed. These limits detect changes relative to a baseline; passing them does not make an already slow workload acceptable.

Release builds, physical Android, lower-end phones, prolonged memory profiling, GPU frame presentation and thermal/power variation remain release validation work in [#23](https://github.com/getcortexlabs/mavis-ui/issues/23) and [#45](https://github.com/getcortexlabs/mavis-ui/issues/45). Web motion in these measurements is CSS; Jolt Web remains #32.

## Recorded observations

The baseline data and measured limits are recorded alongside this protocol in `performance/baseline`. Values describe the stated workload and targets only. The library's production measurement algorithms are unchanged by #26.

## Compare production Web interactions (#430)

Build both revisions with Node 22.23.3, the pinned dependencies and Playwright Chromium. In each checkout run `npm ci`, `npm run build --workspace @getcortexlabs/mavis-core` and `npm run build --workspace @getcortexlabs/mavis-web`. From the candidate run:

```sh
node scripts/compare-web-interactions.mjs ../mavis-base list
node test/performance/virtual-rows.mjs ../mavis-base
```

The second command isolates row geometry. It alternates 20 measured batches of 200 size changes and queries across 10,000 rows after five warm-ups and checks the same results. This excludes rendering.

Omit `list` to run all five workloads. `board` filters a responsive Kanban, `list` updates and scrolls 1,000 items while editing, `sheet` opens and closes an editor, `drawing` keeps one drawing through 30 measured cache returns then evicts it, and `dashboard` updates four animated gauges under reduced motion. Each checkout receives the same fixture. All scenarios use reduced motion to isolate update cost. The existing catalog checks still exercise playback in Chromium and WebKit.

Review `artifacts/performance/comparison`. Each run includes commit and bundle hashes, versions, startup and first update, six warm-ups followed by 30 observations, DOM counts, browser layout counters and a 250 ms teardown check. Compare JS update time, the synchronous layout read and the next animation callback separately. The last two include browser scheduling. These timings exclude compositor and device input claims. Heap size is a diagnostic sample. Simulators and physical devices stay in the separate native protocol above.

CI compares the PR base and candidate in the same job. Package versions may change explicitly. Browser, Vue, hardware, build mode, fixture and viewport must match. Median and p95 limits use the baseline median absolute deviation, a relative allowance and workload floors in milliseconds. The sheet includes the modal presentation boundary. Missing data, noise, retained work and regressions fail separately. Inspect the samples before changing limits in a reviewed PR. Never promote a failed run as the reference. To exercise the failure paths, append `delay` or `retained` after `list`. The first adds 85 ms to each candidate update and the second leaves an animation running. Both commands must fail.

## Comparar interações Web em produção

O segundo comando isola os cálculos de 10 mil linhas em 20 lotes alternados de 200 alterações e consultas após cinco aquecimentos, sem renderização. Prepare a base e a versão candidata com os mesmos comandos acima. Execute `node scripts/compare-web-interactions.mjs ../mavis-base list
node test/performance/virtual-rows.mjs ../mavis-base` na candidata. Sem `list`, o teste cobre Kanban responsivo, mil linhas com edição, um editor em uma folha, 30 retornos ao desenho em cache e quatro medidores com movimento reduzido. O Chromium usa o mesmo cenário nas duas compilações. A suíte anterior mantém a cobertura de animação no Chromium e no WebKit.

Em `artifacts/performance/comparison`, confira os commits, hashes, versões, início do aplicativo, primeira atualização, seis aquecimentos e 30 amostras. A mediana e o p95 usam a variação medida na base e margens por cenário. O tempo até o próximo callback inclui o agendamento do navegador. FPS, GPU e toque físico exigem medições próprias. Recursos pendentes e trabalho ocioso após a desmontagem falham mesmo com bons tempos. Dados ausentes, ambiente diferente e ruído excessivo impedem a aprovação. Revise qualquer alteração de limites em PR e preserve a referência se houver falha. Para testar a detecção, acrescente `delay` ou `retained` após `list`. Ambos devem falhar.

### Pointer dispatch and layout

Build the production catalog in both checkouts with `npm run build` and `npm run web:build`. From the candidate run `node test/performance/pointer.mjs ../mavis-base .`. Chromium opens the English button and card previews at 390 × 844. After a real mouse entry, each pass sends 22 synthetic bursts of 120 moves. The second pass changes the width of an unrelated absolute element before each event. The report includes host rectangle reads, Chromium layouts, the final light position and the median synchronous dispatch time for the last 20 bursts. Layout counts include setup and settlement. A wrong final position or browser error fails the run. A stable page can take longer in JavaScript even when forced layouts are eliminated. Treat these numbers as a stress test, independent of physical device timing.

### Eventos de ponteiro e layout

Compile os dois catálogos com os comandos acima. Na candidata, rode `node test/performance/pointer.mjs ../mavis-base .`. Depois da entrada do mouse, o Chromium gera 22 lotes de 120 eventos por controle. Na segunda passagem muda a largura de outro elemento a cada evento. Confira as leituras de geometria, a quantidade de layouts, a posição final da luz e a mediana do tempo de envio dos últimos 20 lotes. A página estável pode gastar mais tempo em JavaScript. Esse teste de estresse não mede a latência de um aparelho físico.

## Local Web controls, 2026-12-16

The comparison starts at `6994fa91` with Mavis RC.26, Jolt RC.29 and Vue 3.5.44. Each Vite 6.4.5 production entry exports one component and `createMavisServices({ motion: [] })` as its plugin. With esbuild minification, external Vue and Node 26.13.1, the table counts gzip bytes of the joined static JavaScript chunks, then of all JavaScript chunks. CSS, fonts and images are excluded. These are isolated entries. Shared dependencies make the figures non-additive.

| Component     | Initial before | Initial after | Total before | Total after |
| ------------- | -------------: | ------------: | -----------: | ----------: |
| MImageCompare |          87868 |         42233 |        87868 |       42233 |
| MDataTable    |          75990 |         76096 |       151798 |      151904 |
| MTimePicker   |          62705 |         62775 |       134084 |      134153 |
| MScheduler    |          63721 |         63821 |       113666 |      113756 |
| MImageCropper |          61423 |         61488 |       111289 |      111350 |

Use `scripts/check-modular-consumer.mjs` with a packed consumer to check both size limits and which modules load at startup. Chunk boundaries and minified names can change the byte counts slightly. Run `test/browser/local-controls.browser.ts` with Playwright for a fresh document per interaction. The full catalog can install optional motion features before a control mounts and mask a missing dependency.

In headless Chromium 156.0.8078.4 on macOS, the production probe used a 1280 × 1100 viewport and reduced motion. The 10,000-row table had a single editable text column, 380 px viewport, 48 px estimate and three extra rows on each side. Each of 14 synthetic Tab events after warm-up called the read-only predicate 10,001 times before and 3 times after, counted during event dispatch. Six one-pixel scrolls inside the same row window caused 72 cell value reads before and zero after.

With 12 overlapping UTC appointments and 24 handles, idle window scroll listeners in capture mode fell from 24 to zero. At 120 px per hour with 15-minute slots, six pointer steps from 28 to 34 px below the drag origin caused 972 calls to `Intl.DateTimeFormat.formatToParts` before and zero after. Moving into the next slot recalculates the time. These counts measure work, independent of frame rate.

### Controles locais na Web

A tabela compara o JavaScript inicial e total de cada controle isolado, em bytes gzip. A base é `6994fa91`. Cada entrada usa o mesmo Vite em produção com Vue externo e `createMavisServices({ motion: [] })`. Os valores excluem CSS, fontes e imagens. Somá-los contaria dependências compartilhadas mais de uma vez.

Use o consumidor empacotado para conferir os limites e as dependências iniciais. No Playwright, `test/browser/local-controls.browser.ts` abre uma página nova por interação. No Chromium 156.0.8078.4 em macOS com movimento reduzido e janela de 1280 × 1100, cada Tab na tabela de 10 mil linhas passou de 10.001 consultas de edição para 3. Seis movimentos de um pixel na mesma janela de linhas passaram de 72 leituras das células para zero.

No agendador com 12 eventos em UTC e 24 alças, os ouvintes de rolagem em repouso caíram de 24 para zero. Com 120 px por hora e intervalos de 15 minutos, seis movimentos de 28 a 34 px abaixo da origem passaram de 972 chamadas a `formatToParts` para zero. O teste também verifica que o cálculo volta a ocorrer no próximo intervalo. Esses contadores medem trabalho executado. A latência percebida depende também do navegador e do dispositivo.

## Reviewing deck size and native evidence (#543, #430)

After `npm run release:pack` and `npm run release:check`, run `node scripts/check-deck-consumer.mjs`. CI reuses the installed Vite 8 toolchain in the NativeScript Vite consumer to build an independent Web entry. To test a Jolt candidate, use an isolated directory containing the installed Web and core packages and that candidate. Pass the consumer and the Vite installation root as the two arguments. Keep the repository pins intact.

The fixture retains only the named `MSwipeDeck` import on `window`. It externalizes Vue, targets ES2022 and counts each JavaScript chunk once with gzip level 9. In `artifacts/release/deck-consumer.json`, combined means initial plus graph-only plus shared. Layout-only, images and decoration are excluded. With `mavisWeb()` both startup and graph execution must stay free of the full engine. The combined budget is 100,000 bytes. Without the plugin the synchronous fallback stays available.

The native acceptance workflow selects an isolated performance probe on iOS and Android for relevant changes. The `native` label enables device jobs on PRs. A report retains the installed package versions, build mode, motion setting, fixture hash and target. Inspect any `skipped-depth-*` entries separately. The depth guard omits expensive combinations. An omitted depth provides no latency evidence. Run the following command on matching reports.

```sh
node scripts/compare-performance.mjs CURRENT.json BASELINE.json --allow-version-changes
```

Use the flag only for a reviewed change in Mavis, its core or Jolt. The default requires identical versions. Keep NativeScript, Vue, target, fixture and motion settings fixed. Rebuild both sides with the current probe when older reports lack these fields. Use the phone procedure above for physical evidence. On Web, a noisy baseline or candidate blocks a pass. A failed or noisy comparison never updates the reference.

## Revisão do deck e das medições nativas

Depois de empacotar e testar os consumidores, execute `node scripts/check-deck-consumer.mjs`. O relatório em `artifacts/release/deck-consumer.json` separa o JavaScript inicial dos arquivos exclusivos do grafo, exclusivos do layout e compartilhados. O total com o grafo soma o inicial, o exclusivo do grafo e o compartilhado uma vez. Com `mavisWeb()`, o total com o grafo deve ficar abaixo de 100.000 bytes sem carregar o motor completo. Para testar um candidato, passe os diretórios isolados do consumidor e do Vite.

A etiqueta `native` habilita as medições em simulador iOS e emulador Android nos PRs pertinentes. O comando acima aceita diferenças nas versões da Mavis, do core da Mavis e do Jolt quando essas mudanças fazem parte da revisão. O modo padrão exige versões iguais. Preserve o mesmo ambiente, NativeScript, Vue, movimento e código de medição. Refaça as duas medições se faltarem dados nos relatórios antigos. Uma profundidade marcada com `skipped-depth-*` ficou sem medição. Mantenha as evidências de aparelhos físicos separadas. Na Web, ruído na base ou na candidata impede a aprovação. Uma comparação que falhou ou teve ruído nunca substitui a referência.

### Local deck comparison, 2026-12-16

These are local experiments with packed Mavis sources. Both sides include the preceding local control changes. The comparison isolates the Web button changes with Vite 8.3.4. The CI-style consumer also reproduced the RC.29 candidate figures with Vite 8.3.5.

| Jolt                                                                   | mavisWeb() | Initial before → after, gzip bytes | With graph before → after, gzip bytes |
| ---------------------------------------------------------------------- | ---------- | ---------------------------------: | ------------------------------------: |
| RC.29                                                                  | yes        |                   100,510 → 76,265 |                     119,088 → 118,255 |
| RC.29                                                                  | no         |                  102,844 → 100,977 |                     119,439 → 117,572 |
| [PR #703 at 1dd69782](https://github.com/rafaelaugustos/jolt/pull/703) | yes        |                   102,109 → 77,130 |                      119,182 → 96,201 |
| PR #703 at 1dd69782                                                    | no         |                  104,422 → 102,487 |                     121,495 → 119,558 |

The graph can load as soon as a card mounts. For a visible deck, use the combined cost. The local full Web registration measured 390,138 gzip bytes, up 61 bytes from the preceding local control build. Its 390,500-byte limit is unchanged.

### Comparação local do deck

A tabela compara pacotes locais antes e depois da mudança no botão, mantendo as demais otimizações da Mavis nos dois lados. As colunas mostram os bytes gzip iniciais e os bytes após carregar o grafo. Para um deck visível, considere o total da última coluna. A RC.29 adia a maior parte do custo até a montagem. A medição de 96.201 bytes usou o candidato do Jolt. A seção da RC.30 traz a medição com a versão publicada. O registro Web completo cresceu 61 bytes e permaneceu dentro do limite de 390.500 bytes.
