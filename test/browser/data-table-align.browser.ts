import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 1280, height: 800 } })

/** The inline edges of the text of a column's header and of its first cell. */
const edges = (page: Page, column: number) =>
  page.locator('#align-table').evaluate((table, index) => {
    const text = (cell: Element) => {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node && !node.textContent?.trim()) node = walker.nextNode()
      const range = document.createRange()
      range.selectNodeContents(node!)
      const box = range.getBoundingClientRect()
      return { left: Math.round(box.left), right: Math.round(box.right) }
    }
    const header = table.querySelectorAll('thead th')[index]!
    const cell = table.querySelector('tbody tr')!.querySelectorAll('td')[index]!
    const box = header.getBoundingClientRect()
    return {
      header: text(header),
      cell: text(cell),
      column: { left: Math.round(box.left), right: Math.round(box.right) },
    }
  }, column)

async function open(page: Page) {
  await page.goto('/playground/#/checks/table-align')
  await expect(page.getByRole('columnheader', { name: 'Size' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test('the plain header of an end-aligned column ends on the edge of its cells', async ({
  page,
}) => {
  await open(page)
  for (const column of [1, 2]) {
    const found = await edges(page, column)
    expect(found.header.right, `column ${column}`).toBe(found.cell.right)
    expect(found.column.right - found.header.right).toBeLessThan(24)
  }
  const start = await edges(page, 0)
  expect(start.header.left).toBe(start.cell.left)
})

test('a sortable header of an end-aligned column stays at the end', async ({ page }) => {
  await open(page)
  const header = page.getByRole('columnheader', { name: 'Pulls' })
  const column = (await header.boundingBox())!
  const button = (await header.getByRole('button').boundingBox())!
  expect(column.x + column.width - (button.x + button.width)).toBeLessThan(24)
})

test('in a right to left layout the plain header follows its cells to the other edge', async ({
  page,
}) => {
  await open(page)
  await page.locator('#align-table').evaluate((table) => table.setAttribute('dir', 'rtl'))
  for (const column of [1, 2]) {
    const found = await edges(page, column)
    expect(found.header.left, `column ${column}`).toBe(found.cell.left)
    expect(found.header.left - found.column.left).toBeLessThan(24)
  }
})
