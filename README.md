<h1><a href="https://mavis-ui.getcortexlabs.com/"><img alt="Mavis UI — Native apps and the web, built with Vue" src="https://github.com/user-attachments/assets/212a1fa2-369a-44d2-9d82-cc0af5310389" width="100%"></a></h1>

Build apps for **iOS, Android, macOS, Windows and the Web** with Vue. Share screens, state and navigation across targets. Mavis renders native controls on mobile and desktop, and semantic HTML in the browser.

**[Open the live catalog](https://mavis-ui.getcortexlabs.com/playground/)** · [Getting started](https://mavis-ui.getcortexlabs.com/guide/foundation) · [Component reference](https://mavis-ui.getcortexlabs.com/components/) · [Português](https://mavis-ui.getcortexlabs.com/pt-BR/)

## Start with a working app

The Directory starter gives you a searchable list, a detail view and an edit form. Change the search field in `shared/Directory.vue` and every selected host picks up the same change.

```sh
npx @getcortexlabs/create-mavis@rc directory --targets web,native,macos,windows --example directory --no-install
cd directory
npm run install:apps
npm run dev:web
```

Use Node 22.23.3 or later. On a machine with the matching SDK, run `npm run ios`, `npm run android`, `npm run macos` or `npm run windows`. For an existing project, the setup guide lists the renderer package, Jolt peer and registration for your target. [Setup guide](https://mavis-ui.getcortexlabs.com/guide/foundation) · [CLI options](https://mavis-ui.getcortexlabs.com/guide/create)

## Where it runs

| Target | What Mavis ships |
| --- | --- |
| **iOS and Android** | NativeScript-Vue screens with native controls, safe-area and keyboard handling, and Jolt gestures. [Mobile setup](https://mavis-ui.getcortexlabs.com/guide/foundation) |
| **macOS** | A native AppKit application with system menus, keyboard shortcuts and a standalone `.app` bundle. [macOS packaging](https://mavis-ui.getcortexlabs.com/guide/native-desktop#package-the-app) |
| **Windows** | A native XAML Islands application with keyboard navigation and a portable package that bundles its runtime. [Windows packaging](https://mavis-ui.getcortexlabs.com/guide/native-desktop#package-the-app) |
| **Web** | Vue with Vite, or Nuxt with server rendering and static generation. [Vue Web](https://mavis-ui.getcortexlabs.com/guide/web) · [Nuxt](https://mavis-ui.getcortexlabs.com/guide/nuxt) |

| macOS · AppKit | Windows · XAML Islands |
| :---: | :---: |
| [![Community Directory running as a native macOS app](https://github.com/user-attachments/assets/be15af8b-a4e8-4d88-b703-c3fc27fddff1)](https://mavis-ui.getcortexlabs.com/guide/native-desktop) | [![Community Directory running as a native Windows app](https://github.com/user-attachments/assets/0a714662-8113-4531-ad0e-4d3344b40f0a)](https://mavis-ui.getcortexlabs.com/guide/native-desktop) |

Both windows above render the same [Directory.vue](packages/create-mavis/templates/directory/shared/Directory.vue).

The desktop hosts implement **12 shared components**, including grid, inputs, cards and reveal animations. On iOS and Android, React, Angular, Svelte, Solid and plain JS/TS also have direct NativeScript adapters for six foundation components. [Desktop component contracts](https://mavis-ui.getcortexlabs.com/guide/native-desktop#shared-source-and-component-scope) · [Direct adapters](https://mavis-ui.getcortexlabs.com/guide/native-adapters)

## Explore the components in context

| Example | What to try |
| --- | --- |
| [Vehicle](https://mavis-ui.getcortexlabs.com/playground/#/showcase/vehicle?lang=en) | Adjust the climate and charge limit, then switch between the Mavis and Midnight themes. [Vue source](examples/catalog/shared/pages/Vehicle.vue) |
| [Kinetic](https://mavis-ui.getcortexlabs.com/playground/#/showcase/kinetic?lang=en) | Drag the field-notes card, release it and catch it while the spring is still moving. [Native and browser recordings](https://mavis-ui.getcortexlabs.com/showcase/kinetic#recordings) |
| [Morrow](https://mavis-ui.getcortexlabs.com/playground/#/showcase/morrow?lang=en) | Type a draft, switch between sign-in and sign-up, then open the recovery sheet. [Shared form implementation](examples/catalog/shared/auth/AuthForm.vue) |

## Status and development

Mavis is in **release candidate**. The API can change between prereleases. The release notes list tested versions of Mavis and Jolt. The performance protocol records the workloads, devices and limits behind the measurements. [Release notes](CHANGELOG.md) · [Performance protocol](test/performance.md)

To run the catalog from source with Node 22.23.3 or later:

```sh
npm ci
npm run build
npm run web:dev
```

Issues and pull requests are welcome. [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE) · [Artwork and font credits](ASSETS.md)

Built by [Cortex Labs](https://getcortexlabs.com/).
