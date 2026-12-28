import type { Prefs } from '@/lib/prefs'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULTS, getPrefs, updatePrefs } from '@/lib/prefs'
import { openPage } from '../page'

const store = vi.hoisted(() => ({ ticketOffice: vi.fn(() => 'store'), findTicket: vi.fn() }))
vi.mock('@/lib/ticket-store', async original => ({ ...await original<typeof import('@/lib/ticket-store')>(), ...store }))
const COUNTS_NOTHING = { isOffered: false, isOn: false, isAsking: false }
const counts = vi.hoisted(() => ({ read: vi.fn(), answerCounts: vi.fn() }))
vi.mock('@/lib/counts', async original => ({ ...await original<typeof import('@/lib/counts')>(), useCounts: counts.read, answerCounts: counts.answerCounts }))

beforeEach(() => void counts.read.mockReturnValue(COUNTS_NOTHING))
afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  localStorage.clear()
  updatePrefs(DEFAULTS)
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const title = () => screen.queryByRole('dialog')?.querySelector('h1')?.textContent ?? null

describe('the Settings page', () => {
  it.each<[string, keyof Prefs, boolean]>([
    ['Always show the way', 'isLed', true],
    ['Longer days', 'hasLongerDays', true],
    ['Name the plastic', 'namesPlastic', true],
    ['Steady hands', 'hasSteadyHands', true],
    ['Steady lights', 'isSteady', true],
    ['Sound', 'hasSound', false],
    ['Music', 'hasMusic', false],
  ])('has a switch for %s that is kept on the phone', (name, pref, expected) => {
    // 1. Set up: the page as it is the first time
    openPage({ kind: 'settings' })

    // 2. Do one thing: flick that switch
    fireEvent.click(screen.getByRole('switch', { name }))

    // 3. Check: that one changed, nothing else did, and the phone has it
    expect(getPrefs()).toEqual({ ...DEFAULTS, [pref]: expected })
    expect(JSON.parse(localStorage.getItem('lf-prefs')!)).toMatchObject({ [pref]: expected })
  })

  it('turns vibration off', () => {
    // 1. Set up: the page, with vibration on
    openPage({ kind: 'settings' })
    const before = screen.getByRole<HTMLInputElement>('switch', { name: 'Vibration' }).checked

    // 2. Do one thing: flick its switch
    fireEvent.click(screen.getByRole('switch', { name: 'Vibration' }))

    // 3. Check: off, and kept on the phone where the whole game looks
    expect([before, screen.getByRole<HTMLInputElement>('switch', { name: 'Vibration' }).checked]).toEqual([true, false])
    expect(localStorage.getItem('lf-haptics')).toBe('off')
  })

  it('changes the words, and shows which are in use', () => {
    // 1. Set up: the page, with normal words
    openPage({ kind: 'settings' })

    // 2. Do one thing: choose larger ones
    fireEvent.click(within(screen.getByRole('group', { name: 'Words' })).getByRole('radio', { name: 'Larger' }))

    // 3. Check: larger, and marked as chosen
    expect(getPrefs().words).toBe('large')
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Larger' }).checked).toBe(true)
  })

  it('goes to Controls and back again', () => {
    // 1. Set up: Settings, which says what the controls are now
    openPage({ kind: 'settings' })

    // 2. Do one thing: change the controls, and say done
    fireEvent.click(button(/^Controls.*Arrows, medium, A and B on the right/))
    const during = title()
    fireEvent.click(button('Done'))

    // 3. Check: the Controls page, then Settings again
    expect(during).toBe('Controls')
    expect(title()).toBe('Settings')
  })

  it('is reached from Controls, and goes straight back to the village', () => {
    // 1. Set up: the Controls page, in the village
    const { shown } = openPage({ kind: 'controls' })
    fireEvent.click(button(/^More settings/))
    const during = title()

    // 2. Do one thing: go back to the village
    fireEvent.click(button('Back to the village'))

    // 3. Check: Settings, and then nothing in the way
    expect(during).toBe('Settings')
    expect(shown().page).toBeNull()
  })

  it('says the ticket is one price for every new chapter, and what the button beside it is for until it is yours', () => {
    // 1. Set up: somebody without one, and somebody with
    const people = [false, true]

    // 2. Do one thing: read what it says about the ticket, for each
    const rows = people.map((hasTicket) => {
      openPage({ kind: 'settings' }, { save: { hasTicket } })
      const row = within(screen.getByText('The ticket').closest('li')!)
      const words = [screen.queryByText('One price, once, for everywhere there is and every new chapter we add.'), row.queryByText('If you’ve bought it before'), row.queryByText('Yours')]
      cleanup()
      return words.map(line => line !== null)
    })

    // 3. Check: the same promise for both. One can say they have it, and the other already does
    expect(rows).toEqual([[true, true, false], [true, false, true]])
  })

  it('finds a ticket you bought before', async () => {
    // 1. Set up: a new phone, and a store that knows you
    store.findTicket.mockResolvedValue('found')
    const { shown } = openPage({ kind: 'settings' })

    // 2. Do one thing: say you have one
    await act(async () => void fireEvent.click(button(/^The ticket.*I have one/)))

    // 3. Check: yours, it says so, and nobody talks about a tram you have not seen yet
    expect(shown().save.hasTicket).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('There it is. One ticket, and it’s yours.')
    expect(shown().line).toBeNull()
    expect(title()).toBe('Settings')
  })

  it('says so when the store has no ticket of yours', async () => {
    // 1. Set up: a store that has never sold you one
    store.findTicket.mockResolvedValue('none')
    const { shown } = openPage({ kind: 'settings' })

    // 2. Do one thing: say you have one
    await act(async () => void fireEvent.click(button(/^The ticket.*I have one/)))

    // 3. Check: one plain line, and no ticket
    expect(screen.getByRole('status').textContent).toBe('No ticket on this store account. Is there another one you use?')
    expect(shown().save.hasTicket).toBe(false)
  })

  it('lets you change your mind about being counted', () => {
    // 1. Set up: a build that can count, and somebody who said yes
    counts.read.mockReturnValue({ isOffered: true, isOn: true, isAsking: false })
    openPage({ kind: 'settings' })
    const before = screen.getByRole<HTMLInputElement>('switch', { name: 'Count a few things' }).checked

    // 2. Do one thing: turn it off
    fireEvent.click(screen.getByRole('switch', { name: 'Count a few things' }))

    // 3. Check: it showed the yes, and has been told no
    expect(before).toBe(true)
    expect(counts.answerCounts).toHaveBeenCalledWith(false)
  })

  it('has no switch for counting in a build that cannot count', () => {
    // 1. Set up: a build with nowhere to send anything

    // 2. Do one thing: open the page
    openPage({ kind: 'settings' })

    // 3. Check: not offered
    expect(screen.queryByRole('switch', { name: 'Count a few things' })).toBeNull()
  })

  it('has a link to each page on the web that has an address, and none to one that has not', () => {
    // 1. Set up: a build with a privacy page and a help page, and no terms yet
    vi.stubEnv('VITE_PRIVACY_URL', 'https://example.com/privacy')
    vi.stubEnv('VITE_TERMS_URL', ' ')
    vi.stubEnv('VITE_SUPPORT_URL', 'https://example.com/help')

    // 2. Do one thing: open the page
    openPage({ kind: 'settings' })

    // 3. Check: those two, and each leads to its own
    const links = screen.getAllByRole<HTMLAnchorElement>('link').map(({ textContent, href }) => [textContent, href])
    expect(links).toEqual([['Privacy policy', 'https://example.com/privacy'], ['Help and support', 'https://example.com/help']])
  })

  it('says which version of the game it is', () => {
    // 1. Set up: a build with a number on it
    vi.stubEnv('VITE_APP_VERSION', '1.2.0')
    vi.stubEnv('VITE_APP_BUILD', '37')

    // 2. Do one thing: open the page
    openPage({ kind: 'settings' })

    // 3. Check: both numbers, at the foot
    expect(screen.getByText('Version 1.2.0 (37)')).toBeDefined()
  })
})
