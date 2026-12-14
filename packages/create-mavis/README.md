# Create Mavis

Start a project for Web, NativeScript iOS/Android, AppKit macOS and XAML Windows. The desktop presets run shared Vue. Web projects use Vue + Vite or Nuxt with server rendering/static generation. Web and Native share a Vue screen and give each host its own service implementation; desktop hosts run Vue directly on `@getcortexlabs/mavis-desktop`, whose contract says which components and properties each system accepts.

Run `npm create @getcortexlabs/mavis@latest` for the interactive wizard, or pass a project name and options:

```sh
npm create @getcortexlabs/mavis@latest my-app -- --targets web,native --web nuxt --rendering ssr --theme midnight --no-install
```

The terminal wizard uses arrow keys and Enter, with descriptions, inline name validation and a summary before creation. Choose **Back** to revisit a choice or **Change choices** at the summary. Escape or Ctrl-C cancels. Explicit flags are preserved. In CI, supply a project name and flags, or `--yes` for defaults without installation.

Choose **Basic project** (`--example welcome`, the default) or **Search, details and editing** (`--example directory`). The summary includes the example. After creation, the CLI points to `Welcome.vue` or `Directory.vue` in the shared source directory. Both examples support all five presets and npm, pnpm and Yarn; generated instructions follow the chosen manager.

Choose **npm, pnpm or Yarn** regardless of how you launched the creator. The invoking manager is preselected when detected; otherwise npm is the default. `--package-manager pnpm` selects it without a prompt. The generated scripts, README, installation and next steps all use your choice. Before the final summary, the wizard checks whether the selected manager can run. If it cannot, choose another manager, check again, or create without installing; your project choices are preserved. Shell PATH changes require restarting the creator from the updated terminal.

```sh
npm create @getcortexlabs/mavis@latest my-app -- --package-manager pnpm --yes --no-install
cd my-app
pnpm install
pnpm run dev
```

Use `--capabilities` to list supported frameworks, platforms and examples.

- `--dry-run` prints the file plan without writing or installing.
- Existing directories are never merged or overwritten.
- `--install` runs the chosen package manager after creating the project. It must already be available on PATH. A failed install preserves the source for retry.
- `--doctor` checks a generated project's Node, package-manager and native prerequisites without installing tools.
- `--ota init|baseline|publish|serve` sets up signed over-the-air updates for the NativeScript app: the SDK, a manifest key kept outside the project, keys and releases in Orbit, a release check against the store binary's native side, and `ota-ns serve` for local tests. [Over-the-air updates](https://mavis-ui.getcortexlabs.com/guide/ota-updates).
- `mavis.config.json` records the resolved choices and dependency versions.

Node.js 22.16+ is required. Native projects also need the NativeScript CLI and the platform SDK. iOS requires macOS and Xcode. A shared project keeps native dependencies separate from its Web workspace so each renderer loads the correct Vue runtime.

Templates pin **Mavis 0.1.0-rc.25** with **Jolt 0.1.0-rc.29** for Web and **0.1.0-rc.28** for NativeScript and desktop. The CLI and its generated projects use the same Mavis release. Commit the generated lockfile (both lockfiles for a shared project).

pnpm requires **10.26+**. Its generated workspace files keep the mobile installation separate, use a hoisted layout for Vite deduplication, shared imports and NativeScript, and allow only the starter's required dependency build scripts. Yarn Classic and modern Yarn use `node_modules`; initial empty `yarn.lock` files mark separate projects before installation. The starter declares its dependency build scripts explicitly; other package-manager policies remain in effect. If modern Yarn reports a fresh dependency as quarantined, retry after its configured minimum package age. Do not add `apps/mobile` to the Web workspace.

React, Angular, Svelte, Solid and plain JS/TS have direct iOS/Android starters (`--targets native --framework react`, or angular/svelte/solid/plain). Web and desktop presets use Vue. React Web, Next and SDUI remain planned. Shared Vue and TSX compilation for Mac is experimental. The creator reports unsupported choices instead of generating placeholder integrations.

MIT · [Mavis UI](https://github.com/getcortexlabs/mavis-ui)

## NativeScript desktop (RC.15)

```sh
create-mavis studio --targets macos,windows --example directory --no-install
cd studio
npm run install:apps
npm run macos       # on macOS
npm run windows     # on Windows
```

These experimental presets are included in RC.15. The macOS runtime is NativeScript AppKit. Desktop needs Node 22.23.3+. Mac uses Apple Silicon/macOS 13.3+; Windows uses Windows 10 build 18362+ and the Windows SDK. Run `--doctor` on each OS.

The initial desktop contract has 12 components with bounded props; `--capabilities --json` lists them. It does not imply the full Vue mobile catalog runs on desktop. MReveal uses the public Jolt AppKit and Windows drivers to fade in with system motion preferences.

Use `--add-macos` or `--add-windows` to preview an existing Vue app's desktop host; `--write` applies it and prints the install and run commands for the project's package manager. Only `--entry` and the files it imports are checked against the desktop contract; findings come grouped by file and kind, and `--json` returns them as data. `--starter` writes a starter entry that fits the contract when the project has none. Source files stay in place, and `mavis.config.json` only gains the desktop keys. Custom app providers/router remain application-owned. `package:macos` produces an ad hoc signed .app; `package:windows` produces an unsigned portable folder. Both include Node and native runtimes. See the [desktop guide](https://mavis-ui.getcortexlabs.com/guide/native-desktop) for exact coverage and distribution limits.

## Shared screens and portability

`#mavis` resolves shared named imports and types for Vue + Vite SPA, Nuxt SSR/SSG and NativeScript iOS/Android. The new `--example directory` adds shared search, details, editing, persistence and automatic navigation through an app-owned router adapter.

`--check-portability` reports platform dependencies with locations, and then, for each shared file, whether the experimental Mac target can compile it and why not. `--fix-imports` previews safe named-import changes to `#mavis`; add `--write` to apply. `--path` selects a source directory and `--json` emits structured diagnostics. `--doctor` also runs this source audit. Unknown dependencies, HTML/CSS and device services still require review and target tests.

## Add a host to an existing Mavis application (RC.12)

Run `create-mavis --add-native` in a Vue + Vite/Nuxt package, or `create-mavis --add-web [--web nuxt]` in a NativeScript-Vue package. Use `--dry-run` to inspect the plan and `--screen path/to/Screen.vue` to reuse an existing screen without moving it. The command creates an isolated host under `apps`, adds root launch/install scripts and preserves existing source/configuration/lockfiles. Dependencies install only with `--install`; npm, pnpm and Yarn are supported. Conflicts and unsupported workspaces/version baselines are reported before writing. The selected screen's services, aliases and router remain application-owned; portability diagnostics are not automatic conversion. Align the existing Mavis packages with the creator version before adding a host.

The former SwiftUI target is preserved on [archive/swiftui](https://github.com/getcortexlabs/mavis-ui/tree/archive/swiftui).
