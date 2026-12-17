# Mavis for the desktop

Mavis components for Mac and Windows apps that run Vue through the NativeScript desktop runtimes. The [0.1.x compatibility policy](https://mavis-ui.getcortexlabs.com/guide/stability) covers stable APIs. Licensed under MIT.

The screens are the Vue files a Web or mobile Mavis app already has. This package draws them with native views: AppKit on the Mac, XAML on Windows. There is no WebView.

The quickest way to get a host is the creator, which writes the entry, the bundler setup and the packaging scripts:

```sh
npx @getcortexlabs/create-mavis my-app --targets web,macos
npx @getcortexlabs/create-mavis --add-macos        # in an existing project
```

By hand, a host entry looks like this:

```ts
import { createHost } from '@getcortexlabs/mavis-desktop/macos' // or /windows
import { createDesktopApp, createMavis, mavis, midnight } from '@getcortexlabs/mavis-desktop'
import Home from '../shared/Home.vue'

const host = createHost({ title: 'My app', onClose: () => app.unmount() })
const app = createDesktopApp(host, Home)
app.use(createMavis({ host, theme: mavis, darkTheme: midnight }))
app.mount(host.root)
host.show()
```

`appearance` defaults to `system` and follows the operating system. Pass `navigation: createRouterNavigation(router)` to let `href` on buttons, links and cards go through your router.

## What is here

MScreen, MColumn, MRow, MBox, MGrid, MText, MSpan, MIcon, MInput, MReveal, MButton, MLink, MCard, MAlert, MEmptyState and MThemeProvider, with the properties of their published contracts. Layout follows the same flex, grid and layer rules as the Web and mobile renderers and is computed once for both systems. Motion goes through the Jolt desktop drivers and respects the system's reduced motion setting.

`desktopComponents` from `@getcortexlabs/mavis-desktop/contract` describes every component: the properties it accepts, the ones that are accepted and do nothing on a desktop (form attributes, software keyboard hints), the ones it refuses, and where the two systems differ. `create-mavis --capabilities --json` prints the same data. An attribute outside the contract throws an error that names it.

Attributes that exist only here:

- `shortcut` on MButton: `mod+s`, `mod+shift+k`, `f5`. `mod` is Command on the Mac and Control on Windows.
- `maxLines` and `selectable` on MText.
- `columnSpan` on a child of MGrid.
- `testId` on any component, as an alternative to `id` for finding the native view in a check.

`class` and `data-*` are ignored, so a screen styled for the Web keeps working; `<style>` blocks have no effect.

## Requirements

Node 22.23.3 or newer, Vue 3.5 and Jolt 0.1.0. The Mac host needs macOS 13.3 on Apple Silicon and `@nativescript/macos-node-api`; the Windows host needs Windows 10 build 18362 and `@nativescript/windows-napi`. The icon font is `fonts/lucide.ttf` (ISC, see `fonts/LICENSE`); copy it to `fonts/` beside your bundle, or pass `fonts` to `createHost`.

Keep this package, `@getcortexlabs/mavis-core` and the other Mavis packages on the same version. See the [desktop guide](https://mavis-ui.getcortexlabs.com/guide/native-desktop) for the generated project, packaging and limits.
