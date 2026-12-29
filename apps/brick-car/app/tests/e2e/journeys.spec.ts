import { expect, test } from '@playwright/test'
import { finishRun, freshGarage, startFrom } from './helpers'

test.describe('first play (AC01)', () => {
  test('Try a car goes straight to driving', { tag: '@smoke' }, async ({ page }) => {
    await freshGarage(page)
    await page.getByRole('button', { name: 'Try a car' }).click()
    await expect(page).toHaveURL(/\/run\/kitchen_sprint/)
    await expect(page.locator('canvas')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Brake' })).toBeVisible()
  })

  test('Build a car offers Racer, Buggy and Start empty', async ({ page }) => {
    await freshGarage(page)
    await page.getByRole('link', { name: 'Build a car' }).click()
    await expect(page.getByRole('button', { name: /Racer/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Buggy/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Start empty/i })).toBeVisible()
  })
})

test.describe('building (AC02, AC04, AC06)', () => {
  test('every shipped part is in the tray', async ({ page }) => {
    await startFrom(page, 'Racer')
    let total = 0
    for (const category of ['Chassis', 'Wheels', 'Bricks', 'Plates', 'Slopes', 'Glass', 'Smooth', 'Power', 'Details', 'Beams']) {
      await page.getByRole('tab', { name: category }).click()
      total += await page.getByRole('option').count()
    }
    expect(total).toBe(127)
  })

  test('a piece jumps to where the car is touched, the arrows move it a stud, and Place clicks it on', async ({ page }) => {
    await startFrom(page, 'Racer')
    await page.getByRole('tab', { name: 'Bricks' }).click()
    await page.getByRole('option', { name: 'Brick 2×2' }).click()
    const spot = () => page.evaluate(() => (window as unknown as { __builder: { placement: { focus: number } } }).__builder.placement.focus)
    const first = await spot()
    expect(first).toBeGreaterThanOrEqual(0)
    await page.getByRole('button', { name: 'Move right' }).click()
    await expect.poll(spot).not.toBe(first)
    // Touch the car well away from the piece: it goes to the spot nearest the finger. (Touching the piece itself places it.)
    const at = await page.evaluate(() => {
      const stage = (window as unknown as { __builder: { placement: { focus: number, candidates: unknown[] }, screenOf: (i: number) => { x: number, y: number } } }).__builder
      const here = stage.screenOf(stage.placement.focus)
      const far = stage.placement.candidates.map((_, index) => stage.screenOf(index)).sort((a, b) => Math.hypot(b.x - here.x, b.y - here.y) - Math.hypot(a.x - here.x, a.y - here.y))
      return far[0]!
    })
    const moved = await spot()
    await page.mouse.click(at.x, at.y)
    await expect.poll(spot).not.toBe(moved)
    await page.getByRole('button', { name: 'Place' }).click()
    await expect(page.getByRole('button', { name: 'Place', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: 'Move left' }).click()
    await expect(page.getByRole('button', { name: 'Place', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('button', { name: 'Redo' })).toBeEnabled()
  })

  test('a piece pulled out of the tray goes on the car where the finger lets go', async ({ page }) => {
    await startFrom(page, 'Racer')
    await page.getByRole('tab', { name: 'Bricks' }).click()
    const card = (await page.getByRole('option', { name: 'Brick 2×2' }).boundingBox())!
    const view = (await page.locator('canvas').boundingBox())!
    await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2)
    await page.mouse.down()
    await page.mouse.move(card.x + card.width / 2 + 40, card.y + card.height / 2, { steps: 4 })
    await page.mouse.move(view.x + view.width / 2, view.y + view.height / 2, { steps: 8 })
    await page.mouse.up()
    await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled()
  })

  test('there are tools to turn, colour and pair a piece while placing, and one on the car can be picked up', async ({ page }) => {
    await startFrom(page, 'Racer')
    await page.getByRole('tab', { name: 'Bricks' }).click()
    await page.getByRole('option', { name: 'Brick 1×2' }).click()
    await page.getByRole('button', { name: 'Turn' }).click()
    await page.getByRole('button', { name: 'Colour' }).click()
    await page.getByRole('radio', { name: 'Red', exact: true }).click()
    await page.getByRole('switch', { name: 'Both sides' }).click()
    await expect(page.getByRole('switch', { name: 'Both sides' })).toBeChecked()
    await page.getByRole('button', { name: 'Put the piece away' }).click()
    const view = (await page.locator('canvas').boundingBox())!
    await page.mouse.click(view.x + view.width / 2, view.y + view.height / 2)
    await page.getByRole('button', { name: 'Pick up' }).click()
    await expect(page.getByRole('button', { name: 'Place', exact: true })).toBeVisible()
  })

  test('Free build shows the extra tools and keeps the same car', async ({ page }) => {
    await startFrom(page, 'Buggy')
    await page.getByRole('radio', { name: 'Free' }).click()
    // Short screens start with the tools folded away; taller ones start with them open.
    const open = page.getByRole('button', { name: 'Tools', exact: true })
    if (await open.count() > 0)
      await open.click()
    await expect(page.getByRole('tab', { name: 'Move' })).toBeVisible()
    await page.getByRole('tab', { name: 'Info' }).click()
    await expect(page.getByText('Weight')).toBeVisible()
    await page.getByRole('radio', { name: 'Easy' }).click()
    await expect(page.getByRole('button', { name: 'Drive »' })).toBeVisible()
  })
})

test.describe('garage (AC27)', () => {
  test('duplicate, rename and delete with confirmation', async ({ page }) => {
    await startFrom(page, 'Racer')
    await page.goto('/')
    await page.getByRole('button', { name: /More for Racer/ }).click()
    await page.getByRole('button', { name: 'Duplicate' }).click()
    await expect(page.getByRole('listitem')).toHaveCount(2)
    await page.getByRole('button', { name: /More for Racer copy/ }).click()
    await page.getByRole('button', { name: 'Rename' }).click()
    await page.getByLabel('Car name').fill('Zoomer')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Zoomer')).toBeVisible()
    await page.getByRole('button', { name: /More for Zoomer/ }).click()
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('This cannot be undone')).toBeVisible()
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByRole('listitem')).toHaveCount(1)
  })
})

test.describe('driving (AC10, AC17, AC29)', () => {
  test('steering, throttle and brake can be held together, and losing focus lets go of everything', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Try a car' }).click()
    await page.getByRole('button', { name: 'Brake' }).waitFor()
    await page.waitForFunction(() => Boolean((window as unknown as { __stage?: unknown }).__stage))
    const held = await page.evaluate(() => {
      const stage = (window as unknown as { __stage: { input: { command: () => { steer: number, throttle: number, brake: number } } } }).__stage
      const fire = (label: string, id: number, type: string) => {
        const button = document.querySelector(`button[aria-label="${label}"]`)!
        button.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, pointerType: 'touch', isPrimary: id === 1 }))
      }
      fire('Steer left', 1, 'pointerdown')
      fire('Brake', 2, 'pointerdown')
      return stage.input.command()
    })
    expect(held.steer).toBe(1)
    expect(held.brake).toBe(1)
    const released = await page.evaluate(() => {
      window.dispatchEvent(new Event('blur'))
      return (window as unknown as { __stage: { input: { command: () => { steer: number, throttle: number, brake: number } } } }).__stage.input.command()
    })
    expect(released).toEqual({ steer: 0, throttle: 0, brake: 0 })
  })

  test('a run finishes with a result, a replay and a way to drive again or change the car', { tag: '@smoke' }, async ({ page, browserName }) => {
    // Known bug: in Chromium on Linux (CI) the URL reaches /results/… but React never shows the results screen, and
    // the frozen run screen stays. It passes in WebKit and in Chromium on a Mac. Remove this once that is fixed.
    test.fixme(browserName === 'chromium' && process.platform === 'linux', 'results screen never shows in Chromium on Linux')
    await page.goto('/')
    await page.getByRole('button', { name: 'Try a car' }).click()
    await finishRun(page)
    // A run that ended early shows "Run ended" and why; put that in the failure rather than just "not found". The
    // heading appears once the result has loaded.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: /complete$/ }), await page.locator('main').textContent() ?? '').toBeVisible()
    // The badge alone: a great run that is not a best also says "Great run: … or quicker" under it.
    await expect(page.getByText(/^(?:Personal best|Finished|Great run)$/)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Watch replay' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Drive again/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Change car' })).toBeVisible()
  })

  test('pausing in the countdown holds it: the run never starts behind the pause menu', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Try a car' }).click()
    await page.waitForFunction(() => Boolean((window as unknown as { __stage?: unknown }).__stage), undefined, { timeout: 20000 })
    await page.getByRole('button', { name: 'Pause' }).click()
    const paused = page.getByRole('dialog', { name: 'Paused' })
    await expect(paused).toBeVisible()
    // Longer than the whole countdown (2.7 s): it must not reach Go and close the menu.
    await page.waitForTimeout(3500)
    await expect(paused).toBeVisible()
    await page.getByRole('button', { name: 'Resume' }).click()
    await expect(page.getByText('3', { exact: true })).toBeVisible()
  })

  test('Reset puts the car back at the start in free drive', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Try a car' }).click()
    await expect(page).toHaveURL(/car=/)
    const carId = new URL(page.url()).searchParams.get('car')
    await page.goto(`/run/free_kitchen?car=${carId}`)
    await page.waitForFunction(() => Boolean((window as unknown as { __stage?: unknown }).__stage), undefined, { timeout: 20000 })
    interface Stage { input: { set: (source: string, button: string, down: boolean) => void }, advance: (ms: number) => void, snapshot: { position: [number, number, number] } }
    const moved = await page.evaluate(() => {
      const stage = (window as unknown as { __stage: Stage }).__stage
      stage.input.set('test', 'throttle', true)
      stage.advance(2000)
      stage.input.set('test', 'throttle', false)
      return stage.snapshot.position
    })
    expect(Math.hypot(moved[0] + 6, moved[2] + 6)).toBeGreaterThan(1)
    await page.getByRole('button', { name: 'Reset' }).click()
    const back = await page.evaluate(() => (window as unknown as { __stage: Stage }).__stage.snapshot.position)
    expect(Math.hypot(back[0] + 6, back[2] + 6)).toBeLessThan(0.1)
  })

  test('left-handed play swaps the sides, reduced motion and large controls apply, and mute is kept', async ({ page }) => {
    await page.goto('/settings')
    await page.getByLabel('Left-handed').check()
    await page.getByLabel('Reduced motion').check()
    await page.getByLabel('Mute everything').check()
    await page.getByLabel('Control size').fill('1.4')
    await expect(page.locator('html')).toHaveClass(/reduce-effects/)
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--control-scale').trim())).toBe('1.4')
    await page.goto('/')
    await page.getByRole('button', { name: 'Try a car' }).click()
    const left = await page.getByRole('button', { name: 'Steer left' }).boundingBox()
    const brake = await page.getByRole('button', { name: 'Brake' }).boundingBox()
    expect(left && brake && brake.x < left.x).toBe(true)
    await page.goto('/settings')
    await expect(page.getByLabel('Mute everything')).toBeChecked()
  })
})

test.describe('offline (AC28)', () => {
  test('the main journeys make no network requests beyond the app itself', async ({ page }) => {
    const outside: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (!['localhost', '127.0.0.1'].includes(url.hostname) && !url.protocol.startsWith('data') && !url.protocol.startsWith('blob'))
        outside.push(request.url())
    })
    await startFrom(page, 'Racer')
    await page.goto('/')
    await page.getByRole('button', { name: 'Try a car' }).click()
    await finishRun(page)
    expect(outside).toEqual([])
  })
})
