import type { Save } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

/** Where the phone keeps the village: two copies, in turn. */
const SLOT = 'CapacitorStorage.lf:village.a'

// Every test opens the app afresh. The first time takes a while on a busy machine.
beforeAll(() => import('../open-page'), 60_000)
beforeEach(() => localStorage.clear())
afterEach(cleanup)

/** Puts a village on the phone, as the game would have left it. */
async function keep(patch: Partial<Save>) {
  const { village } = await import('@ld/little-fixing-core')
  const { createKeyValueStorage } = await import('@ld/native')
  const { createGameStore, newGame } = await import('@/game/store')
  const store = createGameStore(village, createKeyValueStorage('lf'))
  const fresh = newGame(7)
  await store.save({ ...fresh, save: { ...fresh.save, seen: ['first-morning'], ...patch } })
}

/** The app opened afresh, with whatever the phone has kept, on the page it opens on. */
async function openApp() {
  vi.resetModules()
  const { getGame, openGame, useGame } = await import('@/game/game')
  const { OpenPage } = await import('../open-page')
  const Game = () => {
    const game = useGame()
    return game ? <OpenPage session={game.session} shape="upright" /> : null
  }
  await openGame()
  render(<Game />)
  return { session: (): Session => getGame()!.session, shown: () => getGame()!.session.getShown() }
}
const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const buttons = () => screen.getAllByRole('button').map(({ textContent }) => textContent)

describe('the title page', { timeout: 20_000 }, () => {
  it('has a start for somebody new, and says who they are before Bex says a word', async () => {
    // 1. Set up: a phone that has never had the game
    const { shown } = await openApp()
    const before = buttons()
    await press('Start')
    const [hello, line] = [screen.getByRole('dialog').textContent, shown().line]

    // 2. Do one thing: get up
    await press('Get up')

    // 3. Check: no new game was offered, the page said who you live with and what you have, and then it is the first morning
    expect(before).toEqual(['Start', 'Settings'])
    expect(hello).toMatch(/Bex.*3D printer.*Find it.*Measure it.*Print it.*Fit it/)
    expect(line).toBeNull()
    expect(shown().page).toBeNull()
    expect(shown().save.day).toBe(1)
    expect(shown().line).not.toBeNull()
  })

  it('carries on from the day you stopped', async () => {
    // 1. Set up: a village on its ninth day
    await keep({ day: 9, cash: 131 })
    const { shown } = await openApp()

    // 2. Do one thing: carry on
    await press('Carry on: Tue, June')

    // 3. Check: the same village, with nothing in the way
    expect(shown().page).toBeNull()
    expect(shown().save).toMatchObject({ day: 9, cash: 131 })
  })

  it('asks before a new game, and changes nothing if you say no', async () => {
    // 1. Set up: a village on its ninth day, and new game pressed
    await keep({ day: 9 })
    const { shown } = await openApp()
    await press('New game')
    const asked = screen.getByRole('dialog', { name: 'Start a new game?' }).textContent

    // 2. Do one thing: say no
    await press('Cancel')

    // 3. Check: it said what would go, and the village is still there
    expect(asked).toContain('your village as it is, on a Tuesday in June, is gone for good.')
    expect(screen.getByRole('button', { name: 'Carry on: Tue, June' })).toBeDefined()
    expect(shown().save.day).toBe(9)
  })

  it('starts the first morning again when you say yes, and you keep your ticket', async () => {
    // 1. Set up: a village on its ninth day with the ticket bought, and new game pressed
    await keep({ day: 9, cash: 131, hasTicket: true })
    const { shown } = await openApp()
    await press('New game')

    // 2. Do one thing: say yes
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Start a new game?' })).getByRole('button', { name: 'New game' }))
    await vi.waitFor(() => expect(shown().save.day).toBe(1))

    // 3. Check: straight into the first morning, with the ticket and nothing else, and still so when the app opens again
    await vi.waitFor(() => expect(shown().save.hasTicket).toBe(true))
    expect(shown().page).toBeNull()
    expect(shown().save.cash).not.toBe(131)
    await vi.waitFor(() => expect(localStorage.getItem('CapacitorStorage.lf:village.b') ?? localStorage.getItem(SLOT)).toContain('"hasTicket":true'))
    cleanup()
    const again = await openApp()
    expect(again.shown().save).toMatchObject({ day: 1, hasTicket: true })
  })

  it('says a village that cannot be read has been kept, and keeps it', async () => {
    // 1. Set up: a village that has been damaged
    localStorage.setItem(SLOT, '{"oops')

    // 2. Do one thing: open the app
    await openApp()

    // 3. Check: it says so, a new game is ready, and the damaged one is put by
    expect(screen.getByText('Your village couldn’t be read. A copy of it has been kept, and this is a new game.')).toBeDefined()
    expect(buttons()).toEqual(['Start', 'Settings'])
    expect(localStorage.getItem('CapacitorStorage.lf:village.unread')).toContain('oops')
  })

  it('says when a newer version made the village, and writes nothing over it', async () => {
    // 1. Set up: a village from a version that is not out yet
    const newer = JSON.stringify({ v: 99, seq: 5, sum: '', payload: { day: 30 } })
    localStorage.setItem(SLOT, newer)
    const { session } = await openApp()
    const note = screen.getByText(/^A newer version of the game made this village\. Update the game to carry on\./)

    // 2. Do one thing: look round anyway, and do something worth keeping
    await press('Look round')
    await act(async () => session().stop())

    // 3. Check: it said today would not be kept, and the newer village is as it was
    expect(note.textContent).toContain('so today won’t be kept.')
    expect(localStorage.getItem(SLOT)).toBe(newer)
    expect(localStorage.getItem('CapacitorStorage.lf:village.b')).toBeNull()
  })

  it('has a hole where the F goes until you have fitted it', async () => {
    // 1. Set up: the game’s name before
    await keep({ day: 3 })
    await openApp()
    const before = screen.getByRole('heading', { level: 1 }).getAttribute('aria-label')
    cleanup()

    // 2. Do one thing: come back with the F fitted
    await keep({ day: 4, fitted: { 'missing-f': { day: 3, plastic: 'PLA', pieces: 1 } } })
    await openApp()

    // 3. Check: missing, then all there
    expect(before).toBe('Little Fixing, with the F missing')
    expect(screen.getByRole('heading', { level: 1, name: 'Little Fixing' })).toBeDefined()
  })

  it('opens Settings, and is there when you come back', async () => {
    // 1. Set up: Settings, opened from the title page
    await openApp()
    await press('Settings')
    const settings = screen.getByRole('dialog', { name: 'Settings' })

    // 2. Do one thing: go back
    fireEvent.click(within(settings).getByRole('button', { name: 'Back' }))

    // 3. Check: the title page, and not the village
    expect(screen.getByRole('button', { name: 'Start' })).toBeDefined()
  })
})
