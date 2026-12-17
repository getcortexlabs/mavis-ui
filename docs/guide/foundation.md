---
title: Getting started
description: Run the Mavis UI catalog on Web, iOS or Android and register the components in a Vue application.
---

# Getting started

Version `0.1.0-rc.26` is a prerelease for trying Mavis in real apps. The API can change between prerelease versions. Code and documentation use the MIT license.

**Upgrading to RC.26** — Use `@rafaelaugusto/jolt@0.1.0-rc.29` for Web, NativeScript, macOS and Windows. Update the Mavis packages in each host together, commit its lockfile and rebuild native apps. If you use the optional `@rafaelaugusto/jolt-native` adapters, update them to RC.29 too.

**Development checkout** — This checkout uses Jolt `0.1.0-rc.30` on all four platforms. When testing local packages, update Jolt and rebuild native apps. The commands below target the published RC.26.

::: info NativeScript desktop · RC.19
The RC.19 creator uses NativeScript AppKit for Mac and XAML for Windows through the new `@getcortexlabs/mavis-desktop` package, with 99 components in experimental form. [Native desktop setup](./native-desktop) · [Desktop components](./desktop-components).
:::

## Create a project

```sh
npx @getcortexlabs/create-mavis@latest
```

Choose Web, iOS/Android, Mac and Windows through the [creator catalog](./create). Web/desktop use Vue; the five direct native frameworks are separate iOS/Android presets.

## Install in your app

In an existing **NativeScript-Vue** app using Core 9.1.4 and NativeScript-Vue 3.1.3:

```sh
npm install @getcortexlabs/mavis@0.1.0-rc.26 @rafaelaugusto/jolt@0.1.0-rc.29
```

Jolt is required. The core package is installed as a Mavis dependency. Android adapter changes require a native build; when upgrading an existing app, run `ns clean` if metadata from an earlier version remains.

In a **Vue Web** app using Vue 3.5.42:

```sh
npm install @getcortexlabs/mavis-web@0.1.0-rc.26 @rafaelaugusto/jolt@0.1.0-rc.29
```

Import `@getcortexlabs/mavis-web/style.css` in the app entry. It requires Jolt `0.1.0-rc.29`, without native SDKs; see [motion](./motion).

The npm tags `rc` and `latest` target `0.1.0-rc.26` after publication. Keep the exact version while testing. Deep native layouts can still be slow ([#56](https://github.com/getcortexlabs/mavis-ui/issues/56)). VoiceOver may skip a newly inserted offscreen status ([#54](https://github.com/getcortexlabs/mavis-ui/issues/54)). Device and keyboard coverage is incomplete. Read the [release notes](https://github.com/getcortexlabs/mavis-ui/blob/main/CHANGELOG.md) before adopting the release candidate.

The catalog opens on individual components; complete examples live in Showcase. To contribute or run the catalog from source, follow the steps below.

## Run on the Web

With Node 22 or later:

```sh
git clone https://github.com/getcortexlabs/mavis-ui.git
cd mavis-ui
npm ci
npm run build
npm run web:dev
```

Open `/playground/` at the URL printed by Vite. <a href="/playground/" target="_blank" rel="noopener">You can also open the published catalog ↗</a>

## Run on NativeScript

With a configured [NativeScript environment](https://docs.nativescript.org/setup/), after installing and building the packages at the root:

```sh
cd examples/catalog
npm ci
npm run android
# On macOS with Xcode:
npm run ios
```

The app explicitly installs NativeScript-Vue, Jolt and vue-router-ns. Jolt is required by the NativeScript package. After changing library packages, run `npm run build` at the root and restart the app.

## Register components

::: code-group

```ts [NativeScript]
import { createMavis } from '@getcortexlabs/mavis/vue'
import { midnight } from '@getcortexlabs/mavis'

app.use(createMavis({ theme: midnight }))
```

```ts [Web]
import { createMavis } from '@getcortexlabs/mavis-web'
import { midnight } from '@getcortexlabs/mavis-web'
import '@getcortexlabs/mavis-web/style.css'

app.use(createMavis({ theme: midnight }))
```

:::

`app` is the Vue application created for your target platform. On NativeScript, a Screen needs a navigation host such as RouterView. The catalog includes complete startup code for both environments.

For a native screen without a router, the minimal entry is:

```ts
import { createApp, h } from 'nativescript-vue'
import { createMavis } from '@getcortexlabs/mavis/vue'
import App from './App.vue'

// App.vue has one MScreen at its root.
createApp({ render: () => h('Frame', {}, [h(App)]) })
  .use(createMavis())
  .start()
```

Components are registered as `MButton`, `MRow` and so on; Vue also accepts `m-button` and `m-row`. Individual imports are available too. With `@nativescript/vite`, write `MButton` and `MRow`: its Vue compiler treats hyphenated tags as native elements unless your `vite.config.mts` changes `isCustomElement`. Both `@nativescript/webpack` and `@nativescript/vite` pick up the Mavis iOS and Android files.

## Build your first composition

```vue
<m-screen scroll>
  <m-column padding="lg" gap="md">
    <m-text as="h1" variant="title">Your space.</m-text>
    <m-card gap="md">
      <m-text>Ready when you are.</m-text>
      <m-button @click="save">Save</m-button>
    </m-card>
  </m-column>
</m-screen>
```

`save` belongs to your application. Continue with the [component catalog](../components/), customize [themes](./themes), or see components in the [Showcase](../showcase/).

For local component imports and selective Web icons, see [modular installation](./modular).


## Adding platforms and shared platform differences

See [Add a platform](./adopt-platforms) for the RC.12 APIs: `--add-native`/`--add-web`, `MPlatform`, list layout motion, section-relative scroll and navigation transitions.

For React, Angular, Svelte, Solid or JS/TS on NativeScript, see the [direct adapter guide](./native-adapters). Its six-component coverage and versions are separate from the Vue catalog above.
