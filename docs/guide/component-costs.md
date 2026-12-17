<script setup>
import ComponentCosts from "../.vitepress/theme/ComponentCosts.vue"
</script>

# Component costs

How much does a Web component add? Search by name and expand a row to see the controls and Jolt modules identified in the build. Sizes are compressed JavaScript bytes.

Each measurement builds an isolated application with Mavis services. Initial includes static dependencies. Deferred counts every optional chunk, even those a visitor never requests. Components share code when installed together, so adding rows overestimates application cost.

<ComponentCosts />

## Reproduce the report

From the repository root, run `npm run release:pack`, `npm run release:check` and `node scripts/component-costs.mjs`. The test imports installed packages, targets ES2022 and excludes Vue, styles and fonts. It compresses each chunk separately using gzip 9 and Brotli 6. CI limits growth at each stage to 2% or 256 bytes, whichever is larger, and checks dependencies. See the [measurement method and interaction results](https://github.com/getcortexlabs/mavis-ui/blob/main/test/performance.md).

In Mavis 0.1.0 opening an automatic `MSheet` uses 80,628 cumulative gzip bytes, down from 101,490 in RC.27. Initial cost rose from 46,506 to 47,497 bytes. The viewer defers zoom and shared layout until the first opening. The named `MImageViewer` import fell from 88,018 to 44,688 initial gzip bytes. The full interaction may download additional code.
