# AppKit Directory example

The Directory Vue screens and store of the creator, running as JavaScript with native AppKit views through `@nativescript/macos-node-api` and `@getcortexlabs/mavis-desktop`. The example bundles the packages from source, so it is where the Mac host is accepted before a release: `scripts/check-appkit.mjs` drives it through the AppKit event queue.

Requires macOS on Apple Silicon, Node 22.23.3 and Xcode command-line tools. The pinned runtime binary declares macOS 13.3 as its minimum; acceptance on that oldest OS is still pending. Intel and Windows are outside this slice.

From the repository root:

```sh
npm ci
npm ci --prefix examples/appkit
npm run build --prefix examples/appkit
npm start --prefix examples/appkit
```

Search, open a place, edit its name and save. Navigate → Back/Forward keeps the shared store. View → Toggle theme switches between the Mavis and Midnight themes. Standard Edit menu shortcuts go to the native field editor. Data is stored in `~/Library/Application Support/Mavis AppKit Experiment/directory.json`; `MAVIS_APPKIT_STORAGE` overrides this path.

## What is shared

The build imports `Directory.vue`, `Details.vue`, `Edit.vue`, `directory-store.ts`, `routes.ts` and the existing `createDirectoryStorage` host boundary directly from `packages/create-mavis/templates/directory`. Those files are unchanged. Vue compiles the SFCs to JavaScript; Vue Router uses memory history. The app supplies asynchronous file persistence. No application logic is translated to Swift and no browser document renders the UI.

The components, the layout engine, the Vue renderer and the AppKit host come from `packages/desktop`. `src/main.ts` is the whole host of this app: it creates the window, installs the router and Mavis, and supplies file persistence. `src/check.mjs` is the acceptance run.

The NativeScript-Vue renderer depends on NativeScript Core's mobile views, so the desktop hosts use their own Vue custom renderer over AppKit and XAML instead of pretending those UIKit and Android classes exist on a desktop.

## Motion boundary

MReveal fades in through the public `@rafaelaugusto/jolt/appkit` driver. Core Animation plays the transition. Each mounted Reveal owns its native motion until removal or window close. Hiding the view interrupts its fade, and Reduce Motion settles it at its resting opacity.

## Standalone app

```sh
npm run package --prefix examples/appkit
open "examples/appkit/artifacts/Mavis AppKit.app"
```

The `.app` includes its own Node executable, bundled Vue/Directory/Jolt JavaScript, NativeScript runtime and dependency licenses. It needs no installed Node, npm, Edge preview server or network connection at launch. The packager restores framework symlinks omitted by npm, signs the copied binaries and app ad hoc, and verifies that signature. It does not modify the installed dependency.

Ad hoc signing is for local development. Public distribution still requires an appropriate Developer ID signature for nested code, hardened-runtime entitlements suitable for Node/V8 and the native runtime, notarization and stapling. Those steps are not performed here. There is no updater or installer, and no claim of universal Intel/Apple Silicon distribution.

## Validation

```sh
npx tsc --noEmit -p examples/appkit/tsconfig.json
npx vitest run test/desktop-renderer.spec.ts test/desktop-layout.spec.ts test/desktop-components.spec.ts
node scripts/check-desktop-gallery.mjs
node scripts/check-appkit.mjs
```

`check-desktop-gallery.mjs` renders one screen that uses every accepted property through the real AppKit host with no window on screen, checks the native views and writes a picture to `artifacts/desktop-gallery`. The last command builds, packages and relocates the app to a temporary directory with spaces in its name, then runs it using its bundled Node/runtime. Native acceptance uses the AppKit event queue for mouse/keyboard input and checks search, route transitions, resize/theme state, failed and successful saves, persistence, Jolt/Core Animation and cleanup. It requires a WindowServer session in which the app can become key. It does not claim physical-pointer, accessibility or performance acceptance.

`node scripts/check-appkit.mjs --host-only` runs a separate diagnostic using native control actions and the native text editor. This can verify store/rendering/persistence while the session prevents mouse input; with `MAVIS_DESKTOP_OFFSCREEN=1` it runs with no window on screen (`MAVIS_DESKTOP_OFFSCREEN=1 npm run check:host --prefix examples/appkit` after a build). It explicitly does not establish visible animation or UI acceptance. Both variants write evidence under `artifacts/appkit`; the `AppKit packaged native acceptance` CI job runs the full variant.

## Boundaries

The creator generates NativeScript hosts for macOS and Windows on the same package; see the [desktop guide](../../docs/guide/native-desktop.md). The former SwiftUI target is preserved on [archive/swiftui](https://github.com/getcortexlabs/mavis-ui/tree/archive/swiftui).

Components outside the desktop contract and DOM or Nuxt-specific dependencies get explicit diagnostics. Running Vue JavaScript does not make browser APIs or arbitrary Nuxt modules native.

Upstream references: [NativeScript runtime](https://github.com/NativeScript/runtimes/tree/main/packages/macos-node-api), [AppKit example](https://github.com/NativeScript/runtimes/blob/main/platforms/apple/examples/appkit.js), [runtime PR #105](https://github.com/NativeScript/runtimes/pull/105), [Vue custom renderer](https://vuejs.org/api/custom-renderer.html). The example uses the published beta, not unmerged PR code.

Jolt adapter tracking: [rafaelaugustos/jolt#516](https://github.com/rafaelaugustos/jolt/issues/516).
