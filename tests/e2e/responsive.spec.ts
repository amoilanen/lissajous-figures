import { test, expect, type Page } from '@playwright/test'

type StoreState = { drawingState: string; timeSpeed: number; activeVisualization: unknown }

async function getStore(page: Page): Promise<StoreState> {
  return page.evaluate(() => {
    const pinia = (window as unknown as { __pinia: { state: { value: { simulationStore: StoreState } } } }).__pinia
    const s = pinia.state.value.simulationStore
    return { drawingState: s.drawingState, timeSpeed: s.timeSpeed, activeVisualization: s.activeVisualization }
  })
}

async function setTimeSpeed(page: Page, speed: number): Promise<void> {
  await page.evaluate((s) => {
    const pinia = (window as unknown as { __pinia: { state: { value: { simulationStore: StoreState } } } }).__pinia
    pinia.state.value.simulationStore.timeSpeed = s
  }, speed)
}

async function forceFinished(page: Page): Promise<void> {
  await page.evaluate(() => {
    const pinia = (window as unknown as { __pinia: { state: { value: { simulationStore: StoreState } } } }).__pinia
    pinia.state.value.simulationStore.drawingState = 'Finished'
    pinia.state.value.simulationStore.activeVisualization = null
  })
}

const VIEWPORTS: Array<{ width: number; height: number; label: string }> = [
  { width: 375, height: 667, label: 'mobile portrait' },
  { width: 768, height: 1024, label: 'tablet portrait' },
  { width: 1280, height: 800, label: 'desktop' }
]

test.describe('Responsive layout', () => {
  for (const { width, height, label } of VIEWPORTS) {
    test(`works without horizontal scroll at ${width}x${height} (${label})`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await expect.poll(async () => (await getStore(page)).drawingState, { timeout: 15_000 }).toBe('Finished')

      const scrollWidth = await page.evaluate(() => document.body.scrollWidth)
      expect(scrollWidth).toBeLessThanOrEqual(width)

      await setTimeSpeed(page, 0)
      await page.locator('[data-test=draw]').click()

      const button = page.locator('[data-test=pauseOrResume]')
      await expect(button).toBeEnabled({ timeout: 10_000 })
      await expect(button).toHaveText('Pause')
      await button.click()
      await expect(button).toHaveText('Resume')

      await forceFinished(page)
      const downloadPromise = page.waitForEvent('download')
      await page.locator('[data-test=downloadButton]').click()
      const download = await downloadPromise
      expect(download.suggestedFilename()).toMatch(/^lissajous-curve-.*\.png$/)
    })
  }
})
