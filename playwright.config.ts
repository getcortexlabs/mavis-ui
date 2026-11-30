import { defineConfig } from '@playwright/test'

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
    baseURL: 'http://127.0.0.1:4174',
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
        '**/editor-controls.browser.ts',
        '**/motion-lifecycle.browser.ts',
        '**/motion-depth.browser.ts',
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
        '**/layout-motion.browser.ts',
        '**/glyph-lifetime.browser.ts',
        '**/scroll-keyboard.browser.ts',
        '**/image-origin.browser.ts',
        '**/dialog.browser.ts',
        '**/interactive-dialog.browser.ts',
        '**/shared-navigation.browser.ts',
        '**/gesture-relations.browser.ts',
        '**/swipe-actions.browser.ts',
        '**/viewer-disposal.browser.ts',
      ],
    },
  ],
  webServer: [
    {
      command: 'npm run preview --workspace mavis-catalog-web',
      url: 'http://127.0.0.1:4174/playground/',
      reuseExistingServer: !process.env.CI,
    },
    ...(process.env.MAVIS_PLAYGROUND_ONLY
      ? []
      : [
          {
            command: 'npm run docs:preview -- --host 127.0.0.1 --port 4173',
            url: 'http://127.0.0.1:4173',
            reuseExistingServer: !process.env.CI,
          },
        ]),
  ],
})
