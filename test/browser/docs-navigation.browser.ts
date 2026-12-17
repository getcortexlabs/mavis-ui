import { expect, test } from '@playwright/test'
import {
  componentUpdates,
  guideStatus,
  guideUpdates,
  releaseVersion,
} from '../../docs/.vitepress/catalog.mjs'
const docsOrigin = process.env.MAVIS_DOCS_ORIGIN ?? 'http://127.0.0.1:4173'

for (const pt of [false, true]) {
  test(`documentation categories navigate by keyboard and expose release status: ${pt ? 'pt' : 'en'}`, async ({
    page,
  }, info) => {
    const prefix = pt ? '/pt-BR' : ''
    const hydrated = () =>
      page.waitForFunction(() =>
        Boolean(
          (document.getElementById('app') as HTMLElement & { __vue_app__?: unknown })?.__vue_app__,
        ),
      )
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(`${docsOrigin}${prefix}/components/data-table`)
    const version = page.locator('.VPNavBarTitle .release-badge')
    await expect(version).toBeVisible()
    await expect(version).toHaveText(releaseVersion)
    const sidebar = page.locator('.VPSidebar')
    const data = sidebar.locator('.VPSidebarItem.level-0').filter({
      has: page.locator('.catalog-category', {
        hasText: pt ? 'Dados e coleções' : 'Data & collections',
      }),
    })
    await expect(data).not.toHaveClass(/collapsed/)
    await expect(data.locator('.catalog-count')).toHaveText('9')
    // Guides and components changed by the release carry a tag in the menu.
    const guides = sidebar.locator('.VPSidebarItem.level-0').filter({
      has: page.locator('.catalog-category', { hasText: pt ? 'Comece aqui' : 'Start here' }),
    })
    for (const slug of Object.keys(guideUpdates)) {
      const tag = guideStatus(slug, pt)!
      const badge = sidebar.locator(`a[href="${prefix}/guide/${slug}"] .catalog-status`)
      await expect(badge).toHaveText(tag.label)
      await expect(badge).toHaveAttribute('title', tag.description)
    }
    await expect(
      guides
        .locator('.VPSidebarItem.level-1')
        .filter({ hasText: pt ? 'Atualizações pela rede' : 'Over-the-air updates' })
        .locator('.catalog-status'),
    ).toHaveCount('ota-updates' in guideUpdates ? 1 : 0)
    await expect(
      sidebar
        .locator('.VPSidebarItem.level-1')
        .filter({ hasText: pt ? 'Tipografia' : 'Typography' })
        .locator('.catalog-status'),
    ).toHaveCount('typography' in guideUpdates ? 1 : 0)
    await expect(sidebar.locator('.catalog-status')).toHaveCount(
      Object.keys(guideUpdates).length + Object.keys(componentUpdates).length,
    )
    await expect(sidebar.locator('.catalog-legend')).toContainText(`Mavis ${releaseVersion}`)
    await expect(page.locator('.doc-masthead .catalog-status')).toHaveCount(
      'data-table' in componentUpdates ? 1 : 0,
    )
    for (const component of [
      'tree-select',
      'masonry',
      'heatmap',
      'image-cropper',
      'scheduler',
      'notification-center',
    ]) {
      await page.goto(`${docsOrigin}${prefix}/components/${component}`)
      await expect(page.locator('.doc-masthead .catalog-status')).toHaveCount(
        component in componentUpdates ? 1 : 0,
      )
      await expect(page.locator('.component-preview iframe')).toBeVisible()
    }
    await page.goto(`${docsOrigin}${prefix}/components/popover`)
    await expect(page.locator('.doc-masthead .catalog-status')).toHaveCount(
      'popover' in componentUpdates ? 1 : 0,
    )
    const base = sidebar
      .locator('.VPSidebarItem.level-0')
      .filter({ has: page.locator('.catalog-category', { hasText: /^Base$/ }) })
    // SSR already contains the category controls; wait for their keyboard handlers.
    await hydrated()
    await expect(base).toHaveClass(/collapsed/)
    await base.locator(':scope > .item').focus()
    await page.keyboard.press('Enter')
    // A component changed by the next release carries its tag in the link's name.
    const accordion = base.getByRole('link', { name: /^Accordion\b/ })
    await expect(accordion).toBeVisible()
    await accordion.click()
    await expect(page.locator('h1')).toHaveText('Accordion')
    await expect(
      page
        .frameLocator('.component-preview iframe')
        .getByText(pt ? 'Foi útil' : 'Helpful', { exact: true })
        .first(),
    ).toBeVisible()
    await expect(base).not.toHaveClass(/collapsed/)
    await page.locator('.VPNavBarAppearance .VPSwitchAppearance').click()
    await page.screenshot({
      path: info.outputPath('categories-desktop.png'),
      animations: 'disabled',
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    const compositions = sidebar.locator('.VPSidebarItem.level-0').filter({
      has: page.locator('.catalog-category', {
        hasText: pt ? /^Composições$/ : /^Compositions$/,
      }),
    })
    await compositions.locator(':scope > .item').click()
    await compositions
      .getByRole('link', { name: pt ? 'Formulário de autenticação' : 'Auth form', exact: true })
      .click()
    await expect(page).toHaveURL(new RegExp(`${prefix}/showcase/morrow$`))
    await expect(page.locator('h1')).toHaveText('Morrow')
    await expect(sidebar).not.toHaveClass(/open/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.goto(`${docsOrigin}${prefix}/compositions/`)
    await hydrated()
    await expect(page.locator('.vp-doc table tbody tr')).toHaveCount(5)
    await expect(page.locator('.vp-doc')).toContainText(
      pt ? 'demonstrações locais' : 'local demonstrations',
    )
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await expect(sidebar).toHaveClass(/open/)
    await page.screenshot({
      path: info.outputPath('categories-mobile.png'),
      animations: 'disabled',
    })
    await page.goto(`${docsOrigin}${prefix}/guide/architecture`)
    for (const [id, platform] of [
      ['vue-appkit', 'macos'],
      ['vue-windows', 'windows'],
    ] as const) {
      const row = page.locator('tr').filter({ has: page.getByText(id, { exact: true }) })
      await expect(row).toContainText(platform)
      await expect(row).toContainText('0.1.0-rc.15')
      await expect(row).not.toContainText('iOS / Android')
    }
    await expect(
      page.locator('tr').filter({ has: page.getByText('react-nativescript', { exact: true }) }),
    ).toContainText('0.1.0-rc.15')
  })
}

for (const pt of [false, true]) {
  test(`search and sort the stable component report (${pt ? 'PT' : 'EN'})`, async ({ page }) => {
    await page.goto(`${docsOrigin}${pt ? '/pt-BR' : ''}/guide/component-costs`)
    const report = page.locator('.component-costs')
    await expect(report.locator('p')).toContainText('Jolt 0.1.0')
    await page.waitForFunction(
      () =>
        !!(document.querySelector('#app') as HTMLElement & { __vue_app__?: unknown })?.__vue_app__,
    )
    const query = report.getByRole('searchbox')
    await query.fill('msHeet')
    const rows = report.locator('tbody tr')
    await expect(rows).toHaveCount(1)
    await rows.locator('summary').click()
    await expect(rows.locator('small')).toContainText('MButton')
    await expect(rows.locator('small')).toContainText('jolt/web/')
    await query.fill('')
    await report.getByRole('combobox').selectOption('initial')
    await expect
      .poll(async () => {
        const sizes = (await rows.locator('td:first-of-type').allTextContents()).map((text) =>
          Number(text.split('/')[0]!.replace(/\D/g, '')),
        )
        return sizes.length > 90 && sizes.every((v, i) => i === 0 || v <= sizes[i - 1]!)
      })
      .toBe(true)
  })
}
