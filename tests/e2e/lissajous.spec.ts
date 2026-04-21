import { test, expect, type Page } from '@playwright/test'

type StoreState = {
  drawingState: string
  timeSpeed: number
  activeVisualization: unknown
  conditionsInput: { x: { phase: string; frequency: string }; y: { phase: string; frequency: string } }
}

async function installArcCounter(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __arcCount: number }
    w.__arcCount = 0
    const proto = window.CanvasRenderingContext2D.prototype
    const original = proto.arc
    proto.arc = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
      w.__arcCount++
      return original.apply(this, args as Parameters<CanvasRenderingContext2D['arc']>)
    } as typeof proto.arc
  })
}

async function getArcCount(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __arcCount: number }).__arcCount)
}

async function resetArcCount(page: Page): Promise<void> {
  await page.evaluate(() => {
    ;(window as unknown as { __arcCount: number }).__arcCount = 0
  })
}

async function getDrawingState(page: Page): Promise<string> {
  return page.evaluate(() => {
    const pinia = (window as unknown as { __pinia: { state: { value: { simulationStore: StoreState } } } }).__pinia
    return pinia.state.value.simulationStore.drawingState
  })
}

async function setTimeSpeed(page: Page, speed: number): Promise<void> {
  await page.evaluate((s) => {
    const pinia = (window as unknown as { __pinia: { state: { value: { simulationStore: StoreState } } } }).__pinia
    pinia.state.value.simulationStore.timeSpeed = s
  }, speed)
}

async function setDrawingState(page: Page, state: string): Promise<void> {
  await page.evaluate((s) => {
    const pinia = (window as unknown as { __pinia: { state: { value: { simulationStore: StoreState } } } }).__pinia
    pinia.state.value.simulationStore.drawingState = s
    pinia.state.value.simulationStore.activeVisualization = null
  }, state)
}

async function waitForFinished(page: Page): Promise<void> {
  await expect.poll(() => getDrawingState(page), { timeout: 15_000 }).toBe('Finished')
}

test.describe('Lissajous figures app', () => {
  test('renders controls, formula text, and canvas', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('[data-test=draw]')).toBeVisible()
    await expect(page.locator('[data-test=pauseOrResume]')).toHaveCount(1)
    await expect(page.locator('[data-test=phaseX]')).toHaveCount(1)
    await expect(page.locator('[data-test=phaseY]')).toHaveCount(1)
    await expect(page.locator('[data-test=frequencyX]')).toHaveCount(1)
    await expect(page.locator('[data-test=frequencyY]')).toHaveCount(1)
    await expect(page.locator('canvas').first()).toBeVisible()
    await expect(page.getByText('Predefined curve parameters format')).toBeVisible()
  })

  test('calls canvas.arc when Draw is clicked with valid inputs', async ({ page }) => {
    await installArcCounter(page)
    await page.goto('/')
    await waitForFinished(page)
    await resetArcCount(page)
    await setTimeSpeed(page, 0)
    await page.locator('[data-test=draw]').click()
    await expect.poll(() => getArcCount(page), { timeout: 10_000 }).toBeGreaterThan(0)
  })

  test('pauses and resumes drawing', async ({ page }) => {
    await page.goto('/')
    await waitForFinished(page)
    await setTimeSpeed(page, 0)
    await page.locator('[data-test=draw]').click()

    const button = page.locator('[data-test=pauseOrResume]')
    await expect(button).toBeEnabled({ timeout: 10_000 })
    await expect(button).toHaveText('Pause')
    await button.click()
    await expect(button).toHaveText('Resume')
    await button.click()
    await expect(button).toHaveText('Pause')
  })

  test('keeps drawing after changing speed via slider', async ({ page }) => {
    await installArcCounter(page)
    await page.goto('/')
    await waitForFinished(page)
    await setTimeSpeed(page, 0)
    await page.locator('[data-test=draw]').click()
    await expect(page.locator('[data-test=pauseOrResume]')).toBeEnabled({ timeout: 10_000 })
    await resetArcCount(page)

    const thumb = page.locator('.v-slider-thumb').first()
    await thumb.focus()
    await thumb.press('ArrowLeft')
    await thumb.press('ArrowLeft')

    await expect.poll(() => getArcCount(page), { timeout: 10_000 }).toBeGreaterThan(0)
    expect(['Started', 'Resumed', 'Finished']).toContain(await getDrawingState(page))
  })

  test('draws when a preset is selected from the v-select', async ({ page }) => {
    await installArcCounter(page)
    await page.goto('/')
    await waitForFinished(page)
    await setTimeSpeed(page, 0)
    await resetArcCount(page)

    await page.locator('.v-select').click()
    await page.locator('.v-list-item').first().click()

    await expect
      .poll(() => getDrawingState(page), { timeout: 10_000 })
      .toMatch(/^(Started|Resumed)$/)
    await expect.poll(() => getArcCount(page), { timeout: 10_000 }).toBeGreaterThan(0)
  })

  test('saves an image with the expected filename when state is Finished', async ({ page }) => {
    await page.goto('/')
    await waitForFinished(page)
    // Force Finished via window.__pinia per plan §6.3 scenario 6.
    await setDrawingState(page, 'Finished')

    const downloadPromise = page.waitForEvent('download')
    await page.locator('[data-test=downloadButton]').click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/^lissajous-curve-.*\.png$/)
  })
})
