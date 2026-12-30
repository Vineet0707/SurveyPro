// Run the exact document from the built APK in offline Chromium. This test
// simulates the Android MessagePort and picker. It does not install the APK.
import { execFileSync } from 'node:child_process'
import { chromium, devices, expect } from '@playwright/test'
const apk = process.argv[2] || 'releases/SurveyPro-Basic-1.1.2.apk'
const html = execFileSync('tar.exe', ['-xOf', apk, 'assets/index.html'], { maxBuffer: 8_000_000 })
const browser = await chromium.launch({ channel: 'chrome' })
const origin = 'https://appassets.androidplatform.net/'
try {
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    offline: true,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
  })
  await context.route('**/*', async (route) => {
    if (route.request().url() === origin && route.request().isNavigationRequest()) {
      await route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
    } else {
      errors.push(route.request().url().slice(0, 90))
      await route.abort()
    }
  })
  async function connect() {
    await expect(page.getByText('Offline ready')).toBeVisible()
    await expect(page.getByText('Install app')).toHaveCount(0)
    await page.evaluate(() => {
      const ch = new MessageChannel()
      ch.port1.onmessage = (e) => (window.captured = JSON.parse(e.data))
      window.postMessage('surveypro:csv', location.origin, [ch.port2])
    })
  }
  await page.goto(origin)
  await connect()
  await page.evaluate(() => document.fonts.ready)
  expect(
    await page.evaluate(() =>
      Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0),
    ),
  ).toBe(true)
  await page.screenshot({ path: 'tmp/android-dashboard.png', fullPage: true })
  await page.getByText('Campus Road Profile').tap()
  await page.getByLabel('IS (m) row 2', { exact: true }).fill('1.777')
  await page.getByLabel('FS (m) row 6', { exact: true }).fill('1.700')
  await expect(page.getByText('99.400 m', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Balanced', { exact: true })).toBeVisible()
  await page.getByText('Export CSV', { exact: true }).tap()
  await page.waitForFunction(() => !!window.captured)
  const saved = await page.evaluate(() => window.captured)
  expect(saved.filename).toMatch(/observations.csv$/)
  expect(saved.text).toContain('1.777')
  expect(saved.text.charCodeAt(0)).toBe(0xfeff)
  await page.getByText('Results CSV', { exact: false }).tap()
  await page.waitForFunction(() => window.captured.filename.endsWith('results.csv'))
  await page.reload()
  await connect()
  await page.getByText('Campus Road Profile').tap()
  await expect(page.getByLabel('IS (m) row 2', { exact: true })).toHaveValue('1.777')
  const back = () => page.evaluate(() => window.surveyBack())
  expect(await back()).toBe(true)
  await page.getByLabel('Search projects').waitFor()
  expect(await back()).toBe(true)
  await page.getByText('Survey workspace').waitFor()
  await page.getByText('Import CSV', { exact: true }).tap()
  await page
    .getByLabel('Observation file')
    .setInputFiles({
      name: 'triangle.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('station,e,n\nA,0,0\nB,3,0\nC,3,4'),
    })
  await page.getByText('Import project').tap()
  await expect(page.getByText('6.000 m²', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(errors).toEqual([])
  console.log(
    'PASS offline first launch, packaged artwork, project persistence, back navigation, levelling, simulated CSV input/output and area. No external requests.',
  )
} finally {
  await browser.close()
}
