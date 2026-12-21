import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

// The welcome screen of first choices, seen already, except in the test about it.
test.beforeEach(async ({ context }, info) => {
  if (!info.title.includes('welcome'))
    await context.addInitScript(() => localStorage.setItem('template-welcome', 'seen'))
})

async function signIn(page: Page, email: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('secret')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/home/)
}

test.describe('App smoke @smoke', () => {
  test('login screen renders', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  })

  test('has a mobile viewport meta with safe-area support', async ({ page }) => {
    await page.goto('/login')
    const viewport = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(viewport).toContain('viewport-fit=cover')
  })

  test('home route is protected', async ({ page }) => {
    await page.goto('/home')
    await expect(page).toHaveURL(/\/login/)
  })
})

test.describe('Welcome @layout', () => {
  test('a new device makes its welcome choices once, after signing in', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('user-a@example.com')
    await page.getByLabel('Password').fill('secret')
    await page.getByRole('button', { name: 'Sign in' }).click()
    const choices = page.getByRole('region', { name: 'Before you start' })
    await expect(choices.getByRole('switch', { name: 'Vibration' })).toBeChecked()
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible()
    await expect(choices).toBeHidden()
  })
})

test.describe('Tabs layout @layout', () => {
  test('shows the bottom tab bar and navigates between tabs', async ({ page }) => {
    await signIn(page, 'user-a@example.com')

    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav).toBeVisible()
    await nav.getByRole('link', { name: 'Notes' }).click()
    await expect(page).toHaveURL(/\/notes/)
    await expect(page.getByText('Welcome')).toBeVisible()
  })
})

test.describe('Offline @offline', () => {
  test('notes created offline are marked pending and shown in the banner', async ({ page, context }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Notes' }).click()
    await expect(page.getByText('Welcome')).toBeVisible()

    await context.setOffline(true)
    await expect(page.getByRole('status').filter({ hasText: 'You are offline' })).toBeVisible()

    await page.getByRole('button', { name: 'Add note' }).click()
    await page.getByLabel('Title').fill('Written offline')
    await page.getByLabel('Body').fill('Still on this device')
    await page.getByRole('button', { name: 'Save' }).click()

    const offlineNote = page.getByRole('link', { name: /Written offline/ })
    await expect(offlineNote).toBeVisible()
    await expect(offlineNote.getByText('Pending', { exact: true })).toBeVisible()
    await expect(page.getByRole('status').getByText('1 pending')).toBeVisible()

    await context.setOffline(false)
    await expect(offlineNote.getByText('Pending', { exact: true })).toBeHidden({ timeout: 10_000 })
  })

  test('create, reopen, reconnect stores exactly one server record', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('link', { name: 'Notes' }).click()
    await expect(page.getByText('Welcome')).toBeVisible()

    await page.evaluate(() => window.__ldNotesTest?.setOffline(true))
    await page.getByRole('button', { name: 'Add note' }).click()
    await page.getByLabel('Title').fill('Written offline')
    await page.getByLabel('Body').fill('Survives reopen')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('link', { name: /Written offline/ }).getByText('Pending', { exact: true })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('link', { name: /Written offline/ }).getByText('Pending', { exact: true })).toBeVisible()

    await page.evaluate(() => window.__ldNotesTest?.setOffline(false))
    await page.evaluate(() => window.__ldTest?.flush())
    await expect(page.getByText('Pending', { exact: true })).toBeHidden({ timeout: 10_000 })
    await expect(page.getByRole('link', { name: /Written offline/ })).toHaveCount(1)

    const ids = await page.evaluate(() => window.__ldNotesTest?.serverIds() ?? [])
    expect(ids.filter(id => id !== 'welcome')).toHaveLength(1)
  })

  test('expired session keeps the write with the same account', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('link', { name: 'Notes' }).click()
    await page.evaluate(() => window.__ldNotesTest?.setOffline(true))
    await page.getByRole('button', { name: 'Add note' }).click()
    await page.getByLabel('Title').fill('Held for Ada')
    await page.getByLabel('Body').fill('Do not replay as Bee')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Held for Ada')).toBeVisible()

    await page.evaluate(() => {
      window.__ldNotesTest?.setOffline(false)
      window.__ldNotesTest?.expireSession()
    })
    await page.evaluate(() => window.__ldTest?.flush())
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 })

    await signIn(page, 'bee@example.com')
    await page.getByRole('link', { name: 'Notes' }).click()
    await expect(page.getByText('Held for Ada')).toHaveCount(0)
    const whileBee = await page.evaluate(() => window.__ldNotesTest?.serverIds() ?? [])
    expect(whileBee.filter(id => id !== 'welcome')).toHaveLength(0)

    await page.getByRole('link', { name: 'Settings' }).click()
    await page.getByRole('button', { name: /Account/ }).click()
    await page.getByRole('button', { name: 'Sign out', exact: true }).click()
    await signIn(page, 'user-a@example.com')
    await page.getByRole('link', { name: 'Notes' }).click()
    await expect(page.getByText('Held for Ada')).toBeVisible()
    await page.evaluate(() => window.__ldTest?.flush())
    await expect(page.getByText('Pending', { exact: true })).toBeHidden({ timeout: 10_000 })
    const ids = await page.evaluate(() => window.__ldNotesTest?.serverIds() ?? [])
    expect(ids.filter(id => id !== 'welcome')).toHaveLength(1)
  })

  test('account switch does not replay another user queue', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('link', { name: 'Notes' }).click()
    await page.evaluate(() => window.__ldNotesTest?.setOffline(true))
    await page.getByRole('button', { name: 'Add note' }).click()
    await page.getByLabel('Title').fill('Ada only')
    await page.getByLabel('Body').fill('Parked')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Ada only')).toBeVisible()

    await page.getByRole('link', { name: 'Settings' }).click()
    await page.getByRole('button', { name: /Account/ }).click()
    await page.getByRole('button', { name: 'Sign out', exact: true }).click()
    await expect(page).toHaveURL(/\/login/)

    await signIn(page, 'bee@example.com')
    await page.getByRole('link', { name: 'Notes' }).click()
    await expect(page.getByText('Ada only')).toHaveCount(0)

    await page.getByRole('link', { name: 'Settings' }).click()
    await page.getByRole('button', { name: /Account/ }).click()
    await page.getByRole('button', { name: 'Sign out', exact: true }).click()
    await signIn(page, 'user-a@example.com')
    await page.getByRole('link', { name: 'Notes' }).click()
    await expect(page.getByText('Ada only')).toBeVisible()
    await page.evaluate(() => window.__ldNotesTest?.setOffline(false))
    await page.evaluate(() => window.__ldTest?.flush())
    await expect(page.getByText('Pending', { exact: true })).toBeHidden({ timeout: 10_000 })
    const ids = await page.evaluate(() => window.__ldNotesTest?.serverIds() ?? [])
    expect(ids.filter(id => id !== 'welcome')).toHaveLength(1)
  })
})

test.describe('Accounts @auth', () => {
  test('a guest can start without an account and is offered one in settings', { tag: '@smoke' }, async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Continue as guest' }).click()
    await expect(page).toHaveURL(/\/home/)

    await page.getByRole('link', { name: 'Settings' }).click()
    await expect(page.getByRole('button', { name: /Create an account/ })).toBeVisible()
    await page.getByRole('button', { name: /Create an account/ }).click()
    await expect(page).toHaveURL(/\/register/)
    await expect(page.getByRole('heading', { name: 'Keep your progress' })).toBeVisible()
  })

  test('a guest can still reach sign in, to keep what they made', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Continue as guest' }).click()
    await expect(page).toHaveURL(/\/home/)

    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
    await expect(page.getByText('what you made as a guest comes with you')).toBeVisible()
  })

  test('creating an account asks the person to check their email', async ({ page }) => {
    await page.goto('/register')
    await page.getByLabel('Name').fill('Ada')
    await page.getByLabel('Email').fill('ada@example.com')
    await page.getByLabel('Password').fill('a-long-enough-password')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    await expect(page.getByText('ada@example.com')).toBeVisible()
  })

  test('refuses a short password before sending anything', async ({ page }) => {
    await page.goto('/register')
    await page.getByLabel('Name').fill('Ada')
    await page.getByLabel('Email').fill('ada@example.com')
    await page.getByLabel('Password').fill('short')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Use at least 10 characters')).toBeVisible()
  })

  test('the reset link needs a token', async ({ page }) => {
    await page.goto('/reset-password')
    await expect(page.getByRole('heading', { name: 'Link expired' })).toBeVisible()
    await page.goto('/reset-password?token=abc')
    await expect(page.getByRole('heading', { name: 'Choose a new password' })).toBeVisible()
  })

  test('deleting the account signs out and clears what the device held', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('link', { name: 'Settings' }).click()
    await page.getByRole('button', { name: /Account/ }).click()
    await page.getByRole('button', { name: 'Delete my account' }).click()
    await page.getByRole('button', { name: 'Delete account', exact: true }).click()
    await expect(page).toHaveURL(/\/login/)
    await page.goto('/home')
    await expect(page).toHaveURL(/\/login/)
  })
})

// What every app starts with (docs/mobile-ux.md). If one of these fails in a new app, the base has regressed.
test.describe('Mobile feel @base', () => {
  test('buttons press, and the Vibration switch is kept', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await expect(page.locator('html')).toHaveClass(/ld-press/)
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Settings' }).click()
    const vibration = page.getByRole('switch', { name: 'Vibration' })
    await expect(vibration).toBeChecked()
    await vibration.click()
    await page.reload()
    await expect(page.getByRole('switch', { name: 'Vibration' })).not.toBeChecked()
  })

  test('the tab bar keeps clear of the home indicator, counted once', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.addStyleTag({ content: ':root { --safe-area-inset-bottom: 34px !important; }' })
    const gap = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Primary"]')!.getBoundingClientRect()
      return Math.round(window.innerHeight - nav.bottom)
    })
    // The bar's colour runs to the bottom of the screen; its links sit 34px above it.
    expect(gap).toBe(0)
    const linkGap = await page.evaluate(() => {
      const link = document.querySelector('nav[aria-label="Primary"] a')!.getBoundingClientRect()
      return Math.round(window.innerHeight - link.bottom)
    })
    expect(linkGap).toBe(34)
  })

  test('a field with suggestions sits in a fixed footer and opens them upwards', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Notes' }).click()
    await expect(page.getByText('Welcome')).toBeVisible()
    const box = page.getByRole('combobox', { name: 'Find a note' })
    await box.fill('Wel')
    const list = page.getByRole('listbox', { name: 'Find a note' })
    await expect(list.getByRole('option', { name: /Welcome/ })).toBeVisible()
    const [input, options] = await Promise.all([box.boundingBox(), list.boundingBox()])
    expect(options!.y + options!.height).toBeLessThanOrEqual(input!.y)
    await list.getByRole('option', { name: /Welcome/ }).click()
    await expect(page).toHaveURL(/\/notes\/.+/)
    await expect(page.getByRole('button', { name: 'Share note' })).toBeVisible()
  })

  test('an icon-only button has a name and a 44px target, and opens its help in a sheet', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Notes' }).click()
    const info = page.getByRole('button', { name: 'About notes' })
    const box = await info.boundingBox()
    expect(box!.width).toBeGreaterThanOrEqual(44)
    expect(box!.height).toBeGreaterThanOrEqual(44)
    await info.click()
    await expect(page.getByRole('dialog', { name: 'About notes' })).toContainText('Pending')
  })

  test('choices in a sheet are buttons, and the sheet covers the screen wherever it is opened from', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Settings' }).click()
    await page.getByRole('button', { name: /Account/ }).click()
    const sheet = page.getByRole('dialog', { name: 'Account' })
    const choices = sheet.getByRole('button').filter({ hasNotText: '✕' })
    await expect(choices).toHaveCount(4)
    for (const choice of await choices.all()) {
      expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(48)
      // A solid button, not a line of text: it has a background of its own.
      expect(await choice.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
    }
    // Drawn at the top of the page, so no animated or moved block around the button can box it in.
    const overlay = await sheet.evaluate((dialog) => {
      const box = dialog.parentElement!.getBoundingClientRect()
      return { atTop: dialog.parentElement!.parentElement === document.body, width: box.width, height: box.height, screen: { width: window.innerWidth, height: window.innerHeight } }
    })
    expect(overlay.atTop).toBe(true)
    expect(overlay.width).toBe(overlay.screen.width)
    expect(overlay.height).toBe(overlay.screen.height)
  })

  test('a bottom sheet ends at the keyboard', async ({ page }) => {
    await signIn(page, 'user-a@example.com')
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Notes' }).click()
    await page.getByRole('button', { name: 'Add note' }).click()
    // What the shell sets while a keyboard covers the bottom 300px.
    const height = await page.evaluate(() => window.innerHeight - 300)
    await page.evaluate(h => document.documentElement.style.setProperty('--ld-visible-height', `${h}px`), height)
    const sheet = await page.getByRole('dialog', { name: 'New note' }).boundingBox()
    expect(Math.round(sheet!.y + sheet!.height)).toBeLessThanOrEqual(height)
  })
})
