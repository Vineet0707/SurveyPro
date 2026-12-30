import { expect, test } from '@playwright/test'

test('Android download is separate from web installation and responds to connection changes', async ({
  page,
  context,
}) => {
  await page.goto('./')
  const link = page.getByRole('link', { name: 'Download Android APK' })
  await expect(link).toHaveAttribute(
    'href',
    'https://github.com/Vineet0707/SurveyPro/releases/download/v1.1.3/SurveyPro-Basic-1.1.3.apk',
  )
  await expect(link).toHaveAttribute('download', 'SurveyPro-Basic-1.1.3.apk')
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(link).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
  await expect(page.getByRole('button', { name: 'Install app' })).toBeVisible()
  await context.setOffline(true)
  await expect(link).toHaveCount(0)
  await expect(page.getByText('Go online to download the APK')).toBeVisible()
  await context.setOffline(false)
  await expect(link).toBeVisible()
})
