import { readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, test } from '@playwright/test'

const png = readFileSync(new URL('../../docs/public/images/vehicle-mavis.png', import.meta.url))
let server: Server, origin: string
test.beforeAll(async () => {
  server = createServer((request, response) => {
    response.writeHead(200, {
      'content-type': 'image/png',
      ...(request.url?.includes('with-cors') ? { 'access-control-allow-origin': '*' } : {}),
    })
    response.end(png)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
test.afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())))

test('a dissolve to a cross-origin image without CORS is refused and keeps the photo', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`/playground/#/checks/image-origin?origin=${encodeURIComponent(origin)}`)
  const status = page.locator('#origin-status')
  await expect(status).toHaveText('ready')
  const photo = page.locator('#origin-photo img, img#origin-photo').first()
  const before = await photo.getAttribute('src')
  await page.locator('#origin-foreign').click()
  await expect(status).toHaveText('refused')
  await expect(page.locator('#origin-failure')).not.toHaveText('')
  expect(await photo.getAttribute('src')).toBe(before)
  await page.locator('#origin-open').click()
  await expect(status).toHaveText('committed', { timeout: 5000 })
  expect(await photo.getAttribute('src')).toBe(`${origin}/with-cors.png`)
  expect(errors).toEqual([])
})
