import { defineConfig } from '@playwright/test'

// Separate checkouts can test side by side on their own ports.
const playgroundPort = Number(process.env.MAVIS_PLAYGROUND_PORT ?? 4174)
const docsPort = Number(process.env.MAVIS_DOCS_PORT ?? 4173)
process.env.MAVIS_DOCS_ORIGIN ??= `http://127.0.0.1:${docsPort}`

export default defineConfig({
  testDir: './test/browser',
  testMatch: '**/*.browser.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: 'list',
  outputDir: 'artifacts/browser',
  use: {
    baseURL: `http://127.0.0.1:${playgroundPort}`,
    viewport: { width: 390, height: 844 },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    {
      name: 'firefox-motion',
      use: { browserName: 'firefox' },
      testMatch: [
        '**/button-card-motion.browser.ts',
        '**/windowed-order.browser.ts',
        '**/replacements.browser.ts',
        '**/editor-controls.browser.ts',
        '**/inspection.browser.ts',
        '**/scroll-sources.browser.ts',
        '**/motion-lifecycle.browser.ts',
        '**/core-press.browser.ts',
        '**/motion-depth.browser.ts',
        '**/jolt-values.browser.ts',
        '**/horizontal-sortable.browser.ts',
        '**/list-exits.browser.ts',
        '**/seekable-scene.browser.ts',
        '**/jolt-scroll-execution.browser.ts',
        '**/reduced-motion.browser.ts',
        '**/preference-race.browser.ts',
        '**/configurator.browser.ts',
        '**/visual-effects.browser.ts',
        '**/visual-surfaces.browser.ts',
        '**/component-motion.browser.ts',
        '**/platform-effects.browser.ts',
        '**/device-motion.browser.ts',
        '**/physical-motion.browser.ts',
        '**/adoption.browser.ts',
        '**/kanban-drop.browser.ts',
        '**/kanban-transfer.browser.ts',
        '**/collection-removals.browser.ts',
        '**/layout-motion.browser.ts',
        '**/glyph-lifetime.browser.ts',
        '**/glyph.browser.ts',
        '**/scroll-keyboard.browser.ts',
        '**/image-origin.browser.ts',
        '**/dialog.browser.ts',
        '**/sheet.browser.ts',
        '**/sheet-close.browser.ts',
        '**/sheet-execution.browser.ts',
        '**/interactive-dialog.browser.ts',
        '**/shared-navigation.browser.ts',
        '**/postcard-gallery.browser.ts',
        '**/gesture-relations.browser.ts',
        '**/swipe-actions.browser.ts',
        '**/touch-prediction.browser.ts',
        '**/deck-graph.browser.ts',
        '**/deck-loading.browser.ts',
        '**/virtual-feed.browser.ts',
        '**/scroll-adoption.browser.ts',
        '**/viewer-disposal.browser.ts',
        '**/docs-compiled-motion.browser.ts',
        '**/catalog-compiled-motion.browser.ts',
        '**/workspace-motion.browser.ts',
        '**/first-frame-motion.browser.ts',
      ],
    },
  ],
  webServer: [
    {
      command: `cd examples/catalog-web && npx vite preview --host 127.0.0.1 --port ${playgroundPort} --strictPort`,
      url: `http://127.0.0.1:${playgroundPort}/playground/`,
      reuseExistingServer: !process.env.CI,
    },
    ...(process.env.MAVIS_PLAYGROUND_ONLY
      ? []
      : [
          {
            command: `npm run docs:preview -- --host 127.0.0.1 --port ${docsPort} --strictPort`,
            url: `http://127.0.0.1:${docsPort}`,
            reuseExistingServer: !process.env.CI,
          },
        ]),
  ],
})
