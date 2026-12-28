import type { Save } from '@ld/little-fixing-core'
import { book, bookShells, shellsEarned, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULTS, getPrefs, updatePrefs } from '@/lib/prefs'
import { openPage } from '../page'

/** That many things mended, all printed in one plastic. */
function mended(plastic: 'PETG' | 'TPU', many: number): Save['fitted'] {
  return Object.fromEntries(village.parts.filter(part => part.plastic === plastic).slice(0, many).map(({ id }) => [id, { day: 2, plastic, pieces: 1 }]))
}
/** Enough in PETG for the sea shell, and three of the five for coral. */
const HALF_WAY: Partial<Save> = { fitted: { ...mended('PETG', 5), ...mended('TPU', 3) } }

/** The handheld is whatever is round the page. */
beforeEach(() => void (document.body.dataset.shell = 'sand'))
afterEach(() => {
  cleanup()
  delete document.body.dataset.shell
  updatePrefs(DEFAULTS)
})

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const tryOn = (name: string) => fireEvent.click(screen.getByRole('radio', { name }))

describe('the Shells page', () => {
  it('says how each one is earned, and how far you have got', () => {
    // 1. Set up: half way through the village, wearing sand
    openPage({ kind: 'shells' }, { save: HALF_WAY })

    // 2. Do one thing: read the list
    const rows = screen.getAllByRole('listitem').map(row => [within(row).getByRole('heading').textContent, ...Array.from(row.querySelectorAll('p'), ({ textContent }) => textContent)])

    // 3. Check: what is yours, what is not, and by how much
    expect(rows).toEqual([
      ['Sand', 'Printed in PLA', 'Yours. In use'],
      ['Sea', 'Fit five things in PETG', 'Yours'],
      ['Coral', 'Fit five things in TPU', '3 of 5'],
      ['Leaf', 'Fit five things in ASA', '0 of 5'],
      ['Night', 'Fit five things in Nylon', '0 of 5'],
    ])
  })

  it('has the four out of the book as well, once there is a book, and says how each is earned', () => {
    // 1. Set up: the same village in June
    const { shown } = openPage({ kind: 'shells' }, { save: { ...HALF_WAY, day: 9 } })

    // 2. Do one thing: read the last four
    const rows = screen.getAllByRole('listitem').slice(5).map(row => [within(row).getByRole('heading').textContent, ...Array.from(row.querySelectorAll('p'), ({ textContent }) => textContent)])

    // 3. Check: one for each share of it, and how far off each is by the book’s own count
    const { done } = book(village, shown().save)
    const [wood, silk, glow, brass] = bookShells(village, shown().save).map(({ at }) => `${done} of ${at}`)
    expect(rows).toEqual([['Wood', 'Nearly a quarter of the book', wood], ['Silk', 'A good part of the book', silk], ['Glow', 'Most of the book', glow], ['Brass', 'All of the book', brass]])
  })

  it('dresses the real handheld while you look, and puts yours back when you leave', () => {
    // 1. Set up: trying on one you have not earned
    const { session } = openPage({ kind: 'shells' }, { save: HALF_WAY })
    press('Try them on')
    tryOn('Night')
    const during = [document.body.dataset.shell, getPrefs().shell]

    // 2. Do one thing: the page goes, however that comes about
    session.closePage()
    cleanup()

    // 3. Check: night while you looked, never written down, and sand again after
    expect(during).toEqual(['night', 'sand'])
    expect(document.body.dataset.shell).toBe('sand')
    expect(getPrefs().shell).toBe('sand')
  })

  it('lets you look at one you have not earned, but not keep it', () => {
    // 1. Set up: trying them on
    openPage({ kind: 'shells' }, { save: HALF_WAY })
    press('Try them on')

    // 2. Do one thing: look at coral, and try to keep it
    tryOn('Coral')
    press('Keep it on')

    // 3. Check: it says how far off it is, and you are still in sand
    expect(screen.getByRole('status').textContent).toBe('Fit five things in TPU. 3 of 5.')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Keep it on' }).disabled).toBe(true)
    expect(getPrefs().shell).toBe('sand')
  })

  it('keeps one you have earned, for good', () => {
    // 1. Set up: trying on sea, which is yours
    const { shown } = openPage({ kind: 'shells' }, { save: HALF_WAY })
    press('Try them on')
    tryOn('Sea')

    // 2. Do one thing: keep it
    press('Keep it on')

    // 3. Check: you are wearing it, the list says so, and it stays yours whatever cracks later
    expect(getPrefs().shell).toBe('sea')
    expect(within(screen.getAllByRole('listitem')[1]!).getByText('Yours. In use')).toBeDefined()
    expect(shellsEarned({ ...shown().save, fitted: {} })).toEqual(['sand', 'sea'])
  })

  it('leaves you in the shell you are wearing when a new village starts', () => {
    // 1. Set up: sea, earned and kept in the last village
    updatePrefs({ shell: 'sea' })

    // 2. Do one thing: open the page on the first morning of a new one
    openPage({ kind: 'shells' }, { save: { fitted: {} } })

    // 3. Check: it is still yours, and still in use
    expect(within(screen.getAllByRole('listitem')[1]!).getByText('Yours. In use')).toBeDefined()
    expect(within(screen.getAllByRole('listitem')[2]!).getByText('0 of 5')).toBeDefined()
  })

  it('has nothing to try them on when the phone is sideways', () => {
    // 1. Set up: the page upright, which offers it
    openPage({ kind: 'shells' })
    const upright = screen.queryByRole('button', { name: 'Try them on' })
    cleanup()

    // 2. Do one thing: open it sideways
    openPage({ kind: 'shells' }, { shape: 'sideways' })

    // 3. Check: not offered, and it says where they show
    expect(upright).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Try them on' })).toBeNull()
    expect(screen.getByText('For holding it upright')).toBeDefined()
  })
})
