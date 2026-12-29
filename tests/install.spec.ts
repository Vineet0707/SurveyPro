import { expect, test, devices } from '@playwright/test'

test('Chrome accepts the manifest for installation', async ({
  playwright,
  browserName,
  baseURL,
  channel,
}) => {
  test.skip(browserName !== 'chromium', 'Chrome DevTools protocol')
  // Private contexts cannot install apps. Use a disposable, isolated browser profile.
  const context = await playwright.chromium.launchPersistentContext('', { channel, baseURL })
  try {
    const page = await context.newPage()
    await page.goto('./')
    await expect(page.locator('header .status')).toContainText('Offline ready')
    const session = await context.newCDPSession(page)
    await session.send('Page.enable')
    const manifest = await session.send('Page.getAppManifest')
    expect(manifest.errors).toEqual([])
    expect((await session.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([])
  } finally {
    await context.close()
  }
})
test('standalone manifest and icons work offline', async ({ page, context, browserName }) => {
  await page.goto('./')
  await expect(page.locator('header .status')).toContainText('Offline ready')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  const response = await page.goto('./?launch=offline')
  if (browserName === 'chromium') expect(response?.fromServiceWorker()).toBe(true)
  await expect(page.getByText('Campus Road Profile')).toBeVisible()
  const result = await page.evaluate(async () => {
    const url = document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href
    const manifest = await (await fetch(url)).json()
    const icons = [
      ...manifest.icons,
      document.querySelector<HTMLLinkElement>('link[rel=apple-touch-icon]')!,
    ]
    const sizes = []
    for (const icon of icons) {
      const img = new Image()
      img.src = icon.href || new URL(icon.src, url).href
      await img.decode()
      sizes.push([icon.purpose || 'apple', img.naturalWidth, img.naturalHeight])
    }
    return {
      sizes,
      mode: manifest.display,
      launch: new URL(manifest.start_url, url).href,
      scope: new URL(manifest.scope, url).href,
    }
  })
  expect(result).toEqual({
    mode: 'standalone',
    launch: new URL('./', page.url()).href,
    scope: new URL('./', page.url()).href,
    sizes: [
      ['any', 192, 192],
      ['any', 512, 512],
      ['maskable', 512, 512],
      ['apple', 180, 180],
    ],
  })
})

test('browser install prompt is single-use and cancellation keeps projects accessible', async ({
  page,
}) => {
  await page.goto('./')
  await expect(page.locator('header .status')).toContainText('Offline ready')
  await page.evaluate(() => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => ({ outcome: 'dismissed' }),
    })
    window.dispatchEvent(event)
  })
  await page.getByRole('button', { name: 'Install app' }).click()
  await page.getByText('Install on this device').click()
  await expect(page.getByText(/Installation dismissed/)).toBeVisible()
  await expect(page.getByText('Install on this device')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(page.getByRole('button', { name: 'Install app' })).toHaveCount(0)
  await page.getByText('Campus Road Profile').click()
  await expect(page.getByText('Balanced')).toBeVisible()
})

for (const device of ['iPhone 13', 'Pixel 7']) {
  test(device + ' installation guide and launch assets', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ ...devices[device], baseURL })
    try {
      const page = await context.newPage()
      // Exercise manual instructions even if the browser offers a native prompt.
      await page.addInitScript(() =>
        window.addEventListener('beforeinstallprompt', (e) => e.stopImmediatePropagation(), true),
      )
      await page.goto('./')
      await expect(page.locator('header .status')).toContainText('Offline ready')
      await page.getByRole('button', { name: 'Install app' }).tap()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toContainText(device === 'iPhone 13' ? 'Open as Web App' : 'On Android')
      expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      await page.screenshot({ path: 'test-results/' + device + '-install.png' })
      await page.getByRole('button', { name: 'Close', exact: true }).tap()
      if (device === 'iPhone 13') {
        const launch = await page.evaluate(async () => {
          const links = Array.from(
            document.querySelectorAll<HTMLLinkElement>('link[rel=apple-touch-startup-image]'),
          )
          const matching = links.filter((link) => matchMedia(link.media).matches)
          const img = new Image()
          img.src = matching[0]?.href ?? ''
          await img.decode()
          return [matching.length, img.naturalWidth, img.naturalHeight]
        })
        expect(launch).toEqual([1, 1170, 2532])
      }
      await context.setOffline(true)
      await page.reload()
      await expect(page.getByText('Site Boundary Survey')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    } finally {
      await context.close()
    }
  })
}
