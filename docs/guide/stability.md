# Stability and upgrades

Mavis 0.1.0 starts the stable line with [Jolt 0.1.0](https://github.com/rafaelaugustos/jolt/releases/tag/v0.1.0). Keep Mavis versions aligned across hosts. The nine coordinated packages are core, Web, NativeScript, desktop, the creator and four direct framework adapters.

## Compatibility

Versions 0.1.x preserve stable public imports, props, events, slots and documented behavior. Breaking changes to these APIs require a new minor version and a migration guide. Experimental features and `/experimental` imports may change in a patch. Private `dist` files, internal CSS classes and generated markup are outside the public API.

| Environment | Support in 0.1.x |
| --- | --- |
| Vue Web | Stable client API. [Nuxt SSR, hydration and static generation](./nuxt) remain experimental. |
| NativeScript-Vue | Stable client API for iOS and Android. Check accessibility and performance limits on physical devices. |
| macOS and Windows | Experimental hosts with a [per-component contract](./desktop-components). |
| NativeScript Angular, React, Svelte and Solid | Experimental [direct adapters](./native-adapters) with partial coverage. |

## Migrating from RC.27

1. Review the [update plan](./create#update). For manual projects, pin your Mavis packages and Jolt to `0.1.0`. Update `@rafaelaugusto/jolt-native` too if already installed.
2. Install and commit lockfiles for each host. Rebuild mobile and desktop apps. Android gestures use native Jolt code.
3. Check navigation, focus and reduced motion. Tab paging requires `swipe`. Gallery and calendar enable horizontal gestures by default. Use the [cost report](./component-costs) to review imports.

The npm `latest` channel distributes stable versions. The `rc` channel keeps the last preview. To roll back, restore previous manifests and locks, reinstall and rebuild.

Deep layouts can still be slow ([#56](https://github.com/getcortexlabs/mavis-ui/issues/56)). Verification remains open for [offscreen VoiceOver status](https://github.com/getcortexlabs/mavis-ui/issues/54), [disabled iOS choices](https://github.com/getcortexlabs/mavis-ui/issues/112) and [selection states on Windows](https://github.com/getcortexlabs/mavis-ui/issues/489).
