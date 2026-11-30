# Mavis UI for NativeScript

NativeScript components and themes for Mavis UI `0.1.0-rc.18`, starting with Vue. Experimental prerelease for testing in real apps; the API can change between prerelease versions. Licensed under MIT.

In an existing NativeScript-Vue application:

Alpha.9 includes `createMavisServices` from `@getcortexlabs/mavis/vue/services` for local component imports and the adaptive `MGrid`. See the [modular installation guide](https://mavis-ui.getcortexlabs.com/guide/modular).

```sh
npm install @getcortexlabs/mavis@0.1.0-rc.18 @rafaelaugusto/jolt@0.1.0-rc.18.4
```

```ts
import { createApp, h } from 'nativescript-vue'
import { createMavis } from '@getcortexlabs/mavis/vue'
import App from './App.vue'

// App.vue has one MScreen at its root.
createApp({ render: () => h('Frame', {}, [h(App)]) })
  .use(createMavis())
  .start()
```

Use the existing navigation host when your app already has one. MScreen represents a native Page; do not nest Screens. Android keyboard avoidance requires `adjustResize` on the Activity.

The plugin registers the layout, typography, form, selection, feedback and overlay components, including scoped themes and inline text. See the [component reference](https://mavis-ui.getcortexlabs.com/components/) for the full catalog. Sheet uses Jolt's bottom sheet inside a Screen; with vue-router-ns, pass `claimSystemBack: (claimant) => router.claimSystemBack(claimant)` to `createMavis` so Android back reaches an open sheet first. Icons use the bundled Lucide font: copy `fonts/lucide.ttf` from this package into the app's `fonts` folder. Use `MButton` or `m-button` in Vue templates; with `@nativescript/vite`, use `MButton`, because that integration compiles hyphenated tags as native elements. Both `@nativescript/webpack` and `@nativescript/vite` pick up the Mavis iOS and Android files. Themes are exported from `@getcortexlabs/mavis`; components and theme context are available from `/vue`.

- `@getcortexlabs/mavis-core`: shared themes, spacing, slider step conversion and Vue context.
- `src/native/`: NativeScript behavior, including owned Jolt press effects.
- `platforms/android/java/`: the native flex measurement adapter, compiled by NativeScript.
- `src/vue/`: Vue components, reactive theme context, and optional global registration.

The root entry exports themes and their types. The `/vue` entry exports components, `createMavis`, and `useMavisTheme`. `createMavis({ theme, darkTheme })` follows the device appearance and `setAppearance` overrides it. NativeScript Core 9.1.4+, Jolt 0.1.0-rc.18.2+, and NativeScript-Vue 3.1.3+ are the source development baseline. The consuming Vue app installs all three; Vue is optional on the package metadata so importing theme values does not require a Vue renderer.

Package-consumer validation target: NativeScript Core 9.1.4, NativeScript-Vue 3.1.3, Jolt 0.1.0-rc.18.2, Android runtime 9.1.1 and iOS runtime 9.1.0. See [Getting started](https://mavis-ui.getcortexlabs.com/guide/foundation) for setup.

Changes to the Android adapter require a native build. If an existing checkout reports a missing `com.mavis.ui.FlexLayout` after upgrading, run `ns clean` in the app directory and rebuild to regenerate native metadata.

Other NativeScript frameworks come after the Vue implementation. No adapters for React Native, Flutter, or direct native use are implemented here.

Deep native layouts can be expensive ([#56](https://github.com/getcortexlabs/mavis-ui/issues/56)); VoiceOver can skip a newly inserted offscreen status ([#54](https://github.com/getcortexlabs/mavis-ui/issues/54)). Physical Android and full keyboard coverage remain pending. Read the [release notes](https://github.com/getcortexlabs/mavis-ui/blob/main/CHANGELOG.md) before adopting the release candidate.

The source checkout requires Jolt **0.1.0-rc.18.2** for the experimental visual effects, retained collections, platform motion and sensor integrations. Keep the Mavis packages at the same version. Rebuild native applications after upgrading Jolt.

The framework-free `/native` entry provides `createMavis`, `createNativeComponent`, theme scopes and six native foundation components. Separate `@getcortexlabs/mavis-{react,angular,svelte,solid}-nativescript` packages adapt that foundation; they are not installed for Vue consumers. See the [direct adapter guide](https://mavis-ui.getcortexlabs.com/guide/native-adapters) for exact versions, limited composition coverage and ownership. This addition is included in RC.15.
