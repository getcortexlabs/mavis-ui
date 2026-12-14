# CI coverage

`Check library` cancels obsolete runs on the same PR or branch. Its `plan` job reads
the files the branch changed (`git diff base...head`, so newer commits on `main` that
the branch has not merged do not count) and starts only the jobs that can observe
them. The job summary lists every check and the first file that selected it.

Formatting, types, the unit/SSR suite and the docs build run for every change. The
rest depends on what changed:

Desktop acceptance now runs through `desktop-creator.yml`: the packed CLI creates
Welcome and Directory apps on macOS arm64 and Windows x64, exercises native controls,
packages each app, relocates it outside the checkout and repeats the checks with its
bundled runtime. `native-creator.yml` creates the five direct mobile starters from
tarballs outside the checkout, checks npm/pnpm/Yarn installations and bundles, and
runs native iOS/Android acceptance. Those workflows are independent required review
evidence for creator changes; the library `check` aggregate covers its own jobs.

## Device acceptance

iOS simulators, Android emulators and Mac jobs do not start on an ordinary PR push. The
organization shares five hosted Macs and twenty concurrent jobs across every repository.
One push to a branch that touched `packages/core` used to queue nineteen Mac jobs and
eighteen emulator jobs. Jobs that take one minute to run waited fifty minutes for a
runner, and the Linux gate waited behind the emulators.

These jobs run in two cases:

- The PR has the `native` label. Adding the label starts them for the current commit,
  and every later push runs them again until the label is removed.
- Someone starts the workflow by hand: `gh workflow run native-jolt.yml --ref <branch>`.

Release branches follow the same rule. Label a release PR `native` once its Linux checks
pass, instead of running every device on every push to it.

The path filters still apply, so a labelled PR runs only the workflows that can observe
its files. The jobs are `ios` and `android` in `native-jolt.yml`, `native-adapters.yml`
and `native-creator.yml`, `android` in `masonry.yml`, the macOS entry of
`generated-desktop` in `desktop-creator.yml`, and `appkit.yml`. The Linux and Windows
jobs of those workflows (packed installs, the three-engine Jolt browser run, the Windows
desktop apps) still run on every push that matches their paths.

Adding any other label to a PR also restarts the matching workflows, because GitHub
cannot filter the `labeled` event by label name.

### iOS jobs on a maintainer's Mac

GitHub's hosted Macs are short of capacity: on 30 November 2026 it assigned about two at
a time and cancelled iOS jobs that had waited more than thirty minutes for one. The four
Jolt probes that took eleven to eighteen minutes each on a hosted Mac ran in under four
minutes in total on a local one.

The `ios` jobs of `native-jolt.yml`, `native-adapters.yml` and `native-creator.yml` read
their runner from the repository variable `IOS_RUNNER`. While it holds
`["self-hosted","macOS","mavis-ios"]` they run on self-hosted runners with the `mavis-ios`
label. Delete the variable and they return to `macos-15`:

    gh variable set IOS_RUNNER --body '["self-hosted","macOS","mavis-ios"]'
    gh variable delete IOS_RUNNER

On the maintainer's Mac, `~/actions-runner/runner.sh on mavis-ui` starts its runners and sets
the variable, and `~/actions-runner/runner.sh off mavis-ui` deletes it and stops them. When the
Mac is off, jobs sent to it wait until it returns, so delete the variable first.
Each runner on the Mac reserves its own iPhone and iPad simulators through
`MAVIS_IOS_SIMULATOR` in its `.env` file, so several jobs can run at once without sharing
an app installation. The AppKit and generated desktop jobs stay on hosted Macs because
they drive real windows.

The repository is public. Pull requests from forks keep `macos-15` while `IOS_RUNNER` is set,
and workflows from outside contributors need a maintainer's approval before they run. A fork
can still edit these workflows to name the Mac's label, so read a fork's workflow changes
before approving: an approved job on a self-hosted runner executes with that Mac user's access.

| Changed                                                            | Browser                         | Packed consumers | Nuxt | Performance   | CLI installs |
| ------------------------------------------------------------------ | ------------------------------- | ---------------- | ---- | ------------- | ------------ |
| `packages/core`, `packages/web`, dependencies, CI planner/workflow | All Chromium tests, five shards | Yes              | Yes  | Yes           | Yes          |
| `packages/nativescript`                                            | —                               | Yes              | —    | —             | Yes          |
| `packages/create-mavis`                                            | —                               | —                | —    | —             | Yes          |
| `examples/catalog/shared`                                          | All Chromium tests              | Yes              | Yes  | Workload only | —            |
| `examples/catalog-web`                                             | All Chromium tests              | —                | Yes  | Yes           | —            |
| `examples/catalog` (native app)                                    | —                               | Yes              | —    | —             | —            |
| `docs`, README, deploy workflow                                    | Chromium documentation tests    | —                | —    | —             | —            |
| One `test/browser/*.browser.ts` file                               | That file, every engine         | —                | —    | —             | —            |
| Unit/type tests, device protocols, CHANGELOG                       | —                               | —                | —    | —             | —            |

A change to one job's own harness (its scripts, fixtures or Playwright config) runs
only that job. The rules are the `rules` list in `scripts/ci-plan.mjs`; the first
match wins. A path without a rule, an unavailable diff, or an empty diff keeps every
job, and a planner test fails when a tracked file has no rule, so a new folder is
never skipped silently. A changed browser spec runs alone in Chromium, WebKit and (if it is one of
its files) Firefox, because test-only changes usually fix an engine-specific failure.

The five representative CLI cases cover every preset, all three package managers and
both examples:

| Preset                    | Manager | Example   |
| ------------------------- | ------- | --------- |
| Vue + Vite                | npm     | Welcome   |
| Nuxt                      | pnpm    | Directory |
| Vue + Vite + NativeScript | Yarn    | Directory |
| Nuxt + NativeScript       | npm     | Welcome   |
| NativeScript              | Yarn    | Welcome   |

Branches named `release/*` run in full mode: all Chromium and WebKit tests (three
shards each), Firefox motion, every consumer, Nuxt, performance, and all 30
CLI installs (five presets × three managers × two examples). For any other branch,
use Actions → Check library → Run workflow → **Full browser and CLI matrix**.
Cross-engine issues can therefore be caught later than in the normal PR; use full
mode when investigating Safari or Firefox behavior. `npm run test:web` locally still
runs the complete browser suite.

`npm run check` is split in two parallel jobs: `verify` (format, types, unit/SSR)
and `build` (packages, docs and playground, plus release tarballs when a consumer
job needs them). Downstream jobs download that run's build artifact; no consumer
rebuilds the library before installing its tarballs. Nuxt runs SSR and static
generation as two parallel jobs, each with its own consumer install. Browser jobs use
the official Playwright image, pinned to the version in `package.json`, instead of
installing browsers and OS libraries in every job.

The stable `check` job aggregates every selected job. All of them run on Linux, so the
merge gate never waits for a Mac.
Failure, cancellation, missing results, and a selected job being skipped all fail
the gate. Only jobs that the planner did not select may be skipped. Keep `check`
as the required branch-protection check; individual matrix names vary by run mode.

Yarn creator checks use `npmPreapprovedPackages` for only the exact Jolt version
pinned in the root manifest, so a reviewed prerelease can be tested during its
[initial package-age quarantine](https://yarnpkg.com/configuration/yarnrc#npmMinimalAgeGate).
The workflow derives this descriptor for both creation and platform-adoption checks;
it does not change Yarn's hardened mode, other dependency gates or generated projects.

`Deploy site` runs on `main` only when something in the site changed: the docs, the
Web playground and what it imports (`packages/core`, `packages/web`, the shared
screens, the embedded Nuxt fixture). It builds the site and runs only
`playwright.site.config.ts`: homepage, Mavis image, theme, gallery navigation, a live
component, search and mobile layout in English and Portuguese. The same smoke test
runs in PRs. A successful smoke test is required before publishing the Pages
artifact. Run it manually from Actions when needed.

Draft PR pushes run formatting, types, unit tests and the documentation build. Marking a PR ready for review starts the tests selected from its full diff, including scheduled native device jobs. Each later push to a ready PR uses the same selection. Release branches and explicit full runs retain their complete matrices. Converting a PR back to draft cancels superseded runs.

## Native Jolt job selection

A change confined to a named native probe runs that probe on iOS and Android. A change confined to one of the five Jolt browser specs runs the packed Web catalog. Shared runtime changes, release branches, and manual runs cover all seven native probes on both platforms.

The workflow builds the Mavis packages once on Linux. Native runners restore those package outputs, then build the platform-specific catalog with the original flag for each probe. Groups of up to two compatible probes share a runner, dependency installation, simulator boot and the native build cache. The runner removes the catalog between probes, reports failures independently and uploads the original per-probe artifacts. The tablet checks keep their iPad and Android tablet configuration. The browser job builds only the packed playground it serves.

## Releases

`Release` (`.github/workflows/release.yml`) publishes the eight packages to npm when a
GitHub release is published, the same way Jolt does:

1. Open a `release/x.y.z-rc.n` PR with the version bump in the eight packages, the
   exact `@getcortexlabs/mavis-core` pins, the CLI presets, docs and changelog. The
   branch name runs the full matrix. Merge it.
2. Create the release on the merge commit, for example
   `gh release create v0.1.0-rc.23 --target <merge-commit> --prerelease --title "Mavis UI 0.1.0-rc.23" --notes-file notes.md`.
   Mark prereleases as pre-releases; stable releases carry the Fairy Tail name in the
   title and are not pre-releases.
3. The workflow then checks that the tag is on `main` and matches every package
   version, channel and internal pin; runs formatting, docs, types and the unit suite
   while it packs the tarballs once and installs them in clean Web, NativeScript
   Webpack and NativeScript Vite apps. Once both pass, it uploads those exact
   tarballs back to back in dependency order (core, NativeScript, Web, Desktop, CLI,
   React, Angular, Svelte, Solid) with provenance and sets each package's dist-tags
   right after its upload. It then waits until npm serves every version with the
   same integrity and tags, and attaches the tarballs, `manifest.json`, `SHA256SUMS`
   and `registry.json` to the GitHub release.

npm accepts a package before its dependencies are visible, so the uploads do not wait
for each other. The confirmation reads every package still pending in each round, so
their propagation overlaps: it polls at most 60 times, with ten seconds between rounds.
If npm accepts an upload before its read endpoints expose it, a failed duplicate
upload waits for matching integrity before the packages that depend on it go out.
Missing or different bytes still fail the release. The publication job allows 90
minutes, enough for every upload to need that wait.

Prereleases go to their channel (`rc`, `alpha`, `beta`) and also move `latest` while
no stable version exists; `latest` never moves back to an older version. Stable
versions go to `latest` and leave the prerelease channels alone. A version that is
already on npm with the same bytes is only re-tagged, so a failed run can be re-run
(or started with Actions → Release → Run workflow on the tag). When the failure was in
the release tooling itself, fix it on main and run the workflow from main with the `tag`
input: the packages are still built from the tag, and only `scripts/publish-release.mjs`
comes from main. A version that exists
with different bytes stops the release before anything is published.

### npm access (one-time)

The workflow authenticates with [npm trusted publishing](https://docs.npmjs.com/trusted-publishers);
there is no token to store or rotate. For each package
(`@getcortexlabs/mavis-core`, `@getcortexlabs/mavis`, `@getcortexlabs/mavis-web`,
`@getcortexlabs/create-mavis`,
`@getcortexlabs/mavis-react-nativescript`, `@getcortexlabs/mavis-angular-nativescript`,
`@getcortexlabs/mavis-svelte-nativescript`, `@getcortexlabs/mavis-solid-nativescript`), open npmjs.com → the package → Settings → Trusted
publishing and add GitHub Actions with organization `getcortexlabs`, repository
`mavis-ui`, workflow `release.yml` and environment `npm`. Enable **Allow npm
dist-tag** as well, so the workflow can move `latest` and the channel tags. Each package needs its own publisher configuration. The four direct framework
packages are new in RC.15. For a package's first publication, finish verification
and download the tested `release-packages` artifact. If the package has not yet been
created on npm, publish that exact tarball with an authorized maintainer account
and browser 2FA after its Mavis dependencies are available. Then add the publisher
settings above and resume `Release` on the same tag. The workflow checks integrity
and skips tarballs already published with matching bytes. Do not build replacement
tarballs or change the tag.

If a
token is preferred instead, store a granular npm token as the `NPM_TOKEN` secret of
the `npm` environment; the workflow uses it when it exists.

## Shared Vue conformance

Run a browser shard with `node scripts/check-portable-conformance.mjs --web --shard 1/3`.
The same fixtures can run through NativeScript with `--nativescript ios` or
`--nativescript android`. Set `MAVIS_FIXTURES` for a focused replay.
The desktop creator workflow packages and exercises AppKit on macOS and XAML on Windows.

# Native Jolt compatibility

The `Native Jolt compatibility` workflow rebuilds the catalog with its pinned Jolt version
and runs six independent probes on an iPhone simulator and Android API 35 emulator:
`jolt15`, `pointer`, `screen-components`, `preference`, `touch` and `dashboard`.
The historical probe name is retained; `environment.json` records the actual Jolt and
NativeScript versions and OS runtime. It checks native scroll execution, recycled lists,
anchors, cancellation, reduced motion, combined values and navigation cleanup. Input uses
NativeScript events and native presentation measurements, not physical touch replay.
The pointer probe checks native mouse samples and the shared hover-only affordance as
availability changes. The screen probe also captures header pixels before and after
collapse, with and without parallax, alongside the existing screen component checks.
Reports and native diagnostics are uploaded as `<probe>-<platform>-acceptance`, including
header screenshots in the screen probe. These jobs supplement the JavaScript bundle checks.

The four direct native adapter packages (`@getcortexlabs/mavis-react-nativescript`, `@getcortexlabs/mavis-angular-nativescript`, `@getcortexlabs/mavis-svelte-nativescript`, `@getcortexlabs/mavis-solid-nativescript`) also require first-publication access and trusted-publisher configuration for RC.15. Their package-local peers keep existing Vue consumers isolated.
