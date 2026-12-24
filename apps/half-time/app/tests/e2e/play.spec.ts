import { expect, test } from '@playwright/test'
import { CHRISTMAS_EVE, kickOff, openGame, readHertz, readSave, setPace } from './player'

test.describe('the controls', () => {
  test('gas is dragged, and arrives slowly', async ({ page }) => {
    await openGame(page)
    await kickOff(page, /Cup final/)
    const gas = page.getByRole('slider', { name: 'Gas' })
    const before = Number(await gas.inputValue())
    const box = (await gas.boundingBox())!
    const thumb = box.x + 22 + (before - 1) / 11 * (box.width - 44)
    await page.mouse.move(thumb + 6, box.y + box.height / 2)
    await page.mouse.down()
    // Picking it up off centre does not move it.
    expect(Number(await gas.inputValue())).toBe(before)
    await page.mouse.move(thumb + 86, box.y + box.height / 2, { steps: 4 })
    await page.mouse.up()

    const wanted = Number(await gas.inputValue())
    expect(wanted).toBeGreaterThan(before + 1)
    await expect(page.getByText(`heading for ${wanted.toFixed(1)}`)).toBeVisible()
  })

  test('hydro runs while it is held, even if the finger slides off', async ({ page }) => {
    await openGame(page)
    await kickOff(page, /Cup final/)
    const hydro = page.getByRole('button', { name: /hydro/i })
    const box = (await hydro.boundingBox())!
    await page.mouse.move(box.x + 20, box.y + 20)
    await page.mouse.down()
    await expect(hydro).toContainText('Hydro on')
    await page.mouse.move(box.x + 20, box.y - 200)
    await expect(hydro).toContainText('Hydro on')
    await page.mouse.up()
    await expect(hydro).toContainText('Hold for hydro')
  })

  test('hydro stays on till tapped, for somebody who cannot hold', async ({ page }) => {
    await openGame(page)
    const { settings } = await readSave(page)
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('switch', { name: 'Tap instead of hold' }).click()
    expect(settings.tapHydro).toBe(false)
    await page.getByRole('button', { name: 'Back' }).click()
    await kickOff(page, /Cup final/)
    const hydro = page.getByRole('button', { name: /hydro/i })
    await hydro.click()
    await expect(hydro).toContainText('Hydro on')
    await hydro.click()
    await expect(hydro).toContainText('Tap for hydro')
  })

  test('the whole game plays from a keyboard', async ({ page }) => {
    await openGame(page)
    await kickOff(page, /Cup final/)
    const gas = page.getByRole('slider', { name: 'Gas' })
    const before = Number(await gas.inputValue())
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    expect(Number(await gas.inputValue())).toBeCloseTo(before + 0.4)
    await page.keyboard.press('ArrowUp')
    await expect(page.getByText(/^Lands in \d seconds?$/)).toBeVisible()
    await page.keyboard.down(' ')
    await expect(page.getByRole('button', { name: /Hydro on/ })).toBeVisible()
    await page.keyboard.up(' ')
    await expect(page.getByRole('button', { name: /Hold for hydro/ })).toBeVisible()

    await page.keyboard.press('p')
    await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('getting ready for half-time keeps the lights on', async ({ page }) => {
    await openGame(page)
    await kickOff(page, /Cup final/)
    // Everything that takes time, asked for early.
    await page.keyboard.press('ArrowUp')
    await setPace(page, 4)
    await expect(page.getByText(/^7:4\d, half-time/)).toBeVisible({ timeout: 20_000 })
    await setPace(page, 1)
    for (let press = 0; press < 8; press++)
      await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expect(page.getByText('Here they come')).toBeVisible({ timeout: 10_000 })
    await page.keyboard.down(' ')
    await expect(page.getByText('It’s peaking now')).toBeVisible({ timeout: 10_000 })
    expect(await readHertz(page)).toBeGreaterThan(48.8)
    await expect(page.getByText(/dark$/)).toBeHidden()
    await page.keyboard.up(' ')
  })
})

test.describe('leaving', () => {
  test('a paused day does not move, and again starts it from the top', async ({ page }) => {
    await openGame(page)
    await kickOff(page, /Soap night/, 10)
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Pause' }).click()
    const clock = page.getByRole('main').locator('header p')
    const stopped = await clock.textContent()
    await page.waitForTimeout(500)
    expect(await clock.textContent()).toBe(stopped)
    await setPace(page, 1)
    await page.getByRole('button', { name: 'Again' }).click()
    await expect(clock).toHaveText(/^7:3[0-2],/)
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('a daily grid is kept for later, and carries on where it was', async ({ page }) => {
    await openGame(page)
    await kickOff(page, /Today’s grid/, 10)
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Pause' }).click()
    await page.getByRole('button', { name: 'Finish it later' }).click()
    await expect(page.getByRole('button', { name: /Carry on/ })).toBeVisible()
    const { underWay } = await readSave(page)
    expect(underWay!.date).toBe(CHRISTMAS_EVE)

    await page.reload()
    await page.getByRole('button', { name: /Today’s grid.*Carry on/ }).click()
    await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible()
    await page.getByRole('button', { name: 'Carry on' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})
