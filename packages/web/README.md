# Mavis for Vue Web

Vue Web components and themes for Mavis UI, version `0.1.0-rc.27`. Experimental prerelease for testing in real apps; the API can change between prerelease versions. Licensed under MIT.

Install the Web renderer and its Jolt peer in an existing Vue application.

```sh
npm install @getcortexlabs/mavis-web@0.1.0-rc.27 @rafaelaugusto/jolt@0.1.0-rc.30
```

```ts
import { createApp } from 'vue'
import { createMavis } from '@getcortexlabs/mavis-web'
import '@getcortexlabs/mavis-web/style.css'
import App from './App.vue'

createApp(App).use(createMavis()).mount('#app')
```

For a small first route, import the controls it uses and install `createMavisServices` from `@getcortexlabs/mavis-web/services`. Choose individual SVG icons and `base.css` to skip the icon font. If your app relies on global names, `@getcortexlabs/mavis-web/lazy` registers the catalog and loads advanced controls on demand. The optional `mavisWeb()` plugin from `@getcortexlabs/mavis-web/vite` selects Jolt's single-axis swipe driver. See [modular installation](https://mavis-ui.getcortexlabs.com/guide/modular) for SSR, motion features, shared navigation and bundle measurements.

The stylesheet supplies focus indicators, box overlays, and motion. The plugin registers the layout, typography, form, selection, feedback and overlay components, including scoped themes and inline text. Vue also accepts their `m-*` spellings. See the [component reference](https://mavis-ui.getcortexlabs.com/components/) for the full catalog.

Themes and Vue context come from `@getcortexlabs/mavis-core`. The renderer uses Jolt’s Web modules for component motion and deferred DOM attachment. Browser apps can install it without NativeScript. See the [motion guide](https://mavis-ui.getcortexlabs.com/guide/motion).

Use `MText.as` for HTML heading semantics. Buttons emit a payload-free `click` and retain native HTML keyboard activation. Sliders expose semantic values to accessibility APIs, including fractional steps. Theme state belongs to each app. The package is safe to import during server rendering.

Tested with Vue 3.5.42, Vite 6.4.5, TypeScript 6.0.3 and vue-tsc 3.3.13. See the [Web guide](https://mavis-ui.getcortexlabs.com/guide/web) for setup and portability limits, and the [release notes](https://github.com/getcortexlabs/mavis-ui/blob/main/CHANGELOG.md) for the prerelease scope.

Keep all Mavis packages at the same version. If you share code with a native app, rebuild the native app after upgrading Jolt.
