# Direct NativeScript adapters

One six-component catalog implemented with plain JS/TS, React NativeScript, Angular, Svelte Native and Solid Native. The entrypoints are unreleased; see the [English guide](../../docs/guide/native-adapters.md) or [guia em português](../../docs/pt-BR/guide/native-adapters.md) for versions, peer overrides, ownership and coverage.

From the repository root:

```sh
npm ci
npm run build
cd examples/native-adapters
npm ci
ns run ios --env.framework=react
ns run android --env.framework=solid
```

The default framework is `plain`. Other choices are `react`, `angular`, `svelte` and `solid`. The NativeScript SDK uses `../catalog/App_Resources`. The app imports no Vue renderer.

`--env.adapterCheck` runs the automatic state, control, theme and Jolt lifecycle probe and writes `adapter-check.json` in the app documents directory. `scripts/check-native-adapters.mjs` builds, installs and runs that probe in CI. The CI installs the native foundation and four framework adapter packages from tarballs before building, and stores reports and recordings under `artifacts/native-adapters`.

The five framework files are separate implementations using normal framework state. `_model.ts` contains only fixture data, independent theme scopes, the neutral motion reference and the acceptance bridge. It is not a runtime or shared state engine shipped to library consumers.

## Pull request coverage

An edit to a framework bridge or its catalog entry runs that framework on iOS and Android. Platform-specific sources and the catalog’s shared `App_Resources` run on the affected OS. Changes to the shared native contract, dependencies or test harness exercise all five frameworks. Vue-only changes run the Vue package installation check. The shared navigation modules under `src/vue` are also exported by the direct native entry and exercise all five frameworks.

Ordinary drafts keep the selected Linux package checks. Marking the pull request ready starts its device matrix. Release pull requests and manual runs use the complete matrix. Linux builds and packs the libraries once. Each selected device runner checks the archive hashes, installs those tarballs into the example, and runs its native acceptance probe. Run `node --test test/native-adapter-plan.test.mjs` to check the selection rules.
