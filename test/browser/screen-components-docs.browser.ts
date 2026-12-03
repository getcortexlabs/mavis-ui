import { test, expect } from '@playwright/test'
import { componentUpdates } from '../../docs/.vitepress/catalog.mjs'

const docsOrigin = process.env.MAVIS_DOCS_ORIGIN ?? 'http://127.0.0.1:4173'
for (const pt of [false, true])
  test(`screen component documentation exposes released examples: ${pt ? 'pt' : 'en'}`, async ({
    page,
  }) => {
    for (const name of [
      'collapsible-header',
      'refresh-control',
      'composer',
      'speed-dial',
      'pin-input',
      'animated-text',
    ]) {
      await page.goto(`${docsOrigin}${pt ? '/pt-BR' : ''}/components/${name}`)
      // A page that gained a desktop section in this cycle is tagged Updated.
      await expect(page.locator('.doc-masthead .catalog-status')).toHaveCount(
        name! in componentUpdates ? 1 : 0,
      )
      await expect(page.locator('.vp-doc')).toContainText(
        pt ? 'Incluído na RC.12' : 'Included in RC.12',
      )
      await expect(
        page.frameLocator('.component-preview iframe').locator('[data-testid="component-preview"]'),
      ).toBeVisible()
    }
  })
