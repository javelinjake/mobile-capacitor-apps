import type { Save } from '@ld/little-fixing-core'
import { BOOK, book, bookRows, bookWords, howFull, inTheBook, village, whereNext } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { openStored, STORED } from '@/features/playtest/villages'
import { DEFAULTS, getPrefs, updatePrefs } from '@/lib/prefs'
import { openPage } from '../page'

afterEach(() => {
  cleanup()
  delete document.body.dataset.shell
  updatePrefs(DEFAULTS)
})

const JUNE: Partial<Save> = { day: 9, minute: 600 }
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const everything = () => within(screen.getByRole('list', { name: 'Everything there is' })).queryAllByRole('listitem').map(row => [within(row).getByRole('heading').textContent, ...Array.from(row.querySelectorAll('p'), ({ textContent }) => textContent)])
const plastics = () => within(screen.getByRole('list', { name: 'What it gives you' })).getAllByRole('listitem').map(({ textContent }) => textContent)
/** A village from the Playtest page, as it opens. */
const played = (id: string) => openStored(STORED.find(one => one.id === id)!)!.save

describe('the book', () => {
  it('is under the map in June, and there is nothing about it in May', () => {
    // 1. Set up: the notebook in May, shut again, and the notebook in June
    openPage({ kind: 'notebook', tab: 'map' })
    const inMay = screen.queryByRole('button', { name: BOOK })
    cleanup()
    const { shown } = openPage({ kind: 'notebook', tab: 'map' }, { save: JUNE })

    // 2. Do one thing: press it, and then close it
    press(BOOK)
    const opened = shown().page
    press('Close')

    // 3. Check: only in June, and closing it puts you back at the map
    expect(inMay).toBeNull()
    expect(opened).toEqual({ kind: 'book' })
    expect(shown().page).toMatchObject({ kind: 'notebook', tab: 'map' })
  })

  it('keeps quiet about what you have not heard of, and says how many lines are blank', () => {
    // 1. Set up: the start of June, with hardly a thing done

    // 2. Do one thing: open it
    const { shown } = openPage({ kind: 'book' }, { save: JUNE })

    // 3. Check: a line for each thing you know about, with how many, what it is for and where to go for more, and nothing about the rest but how many
    const known = book(village, shown().save).lines.filter(({ isBlank }) => !isBlank)
    expect(everything()).toEqual(known.map(({ id, done, of }) => [bookWords[id].name, `${done} of ${of}`, bookWords[id].gives, whereNext(village, shown().save, id)]))
    expect(known.length).toBeLessThan(bookRows.length)
    expect(screen.getByText(`${bookRows.length - known.length} more lines are blank. They fill in when their time comes.`)).toBeDefined()
  })

  it('has all thirteen, and what still changes, when there is nothing left', () => {
    // 1. Set up: the morning after all of it, with some puzzles done as well
    const save = { ...played('all-of-it'), daily: { count: 41, done: [] } }

    // 2. Do one thing: open it
    openPage({ kind: 'book' }, { save })

    // 3. Check: every line is full, letters and puzzles only say how many, all four plastics are yours, and it says what there still is
    const rows = everything()
    expect(rows.slice(0, bookRows.length)).toEqual(bookRows.map(({ id, of }) => [bookWords[id].name, `All ${of(village)}`, bookWords[id].full]))
    expect(rows.slice(bookRows.length).map(([name, many]) => [name, /^\d+$/.test(many!)])).toEqual([['Letters mended', true], ['Puzzles done', true]])
    expect(plastics()).toEqual(['WoodYours', 'SilkYours', 'GlowYours', 'BrassYours'])
    expect(screen.getByText('That’s everything. So far.')).toBeDefined()
    expect(screen.getByText('There’s a new puzzle in the tin every day.')).toBeDefined()
  })

  it('can be read down with the arrows as soon as it is open', () => {
    // 1. Set up: the page just opened, with nothing on it picked
    openPage({ kind: 'book' }, { save: JUNE })
    const page = screen.getByRole('dialog')
    const reads = page.querySelector('.lf-more')!

    // 2. Do one thing: down twice and up once, and then down again on a button
    fireEvent.keyDown(page, { key: 'ArrowDown' })
    fireEvent.keyDown(page, { key: 'ArrowDown' })
    const after = reads.scrollTop
    fireEvent.keyDown(page, { key: 'ArrowUp' })
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: 'ArrowDown' })

    // 3. Check: it went down, and half of the way back, and a button is left to itself
    expect(after).toBeGreaterThan(0)
    expect(reads.scrollTop).toBe(after / 2)
  })

  it('puts what is new at the top once it has been full, and says where to go for it', () => {
    // 1. Set up: somebody who had all of it before the last two plans went up
    const save = played('more-now')

    // 2. Do one thing: open it
    openPage({ kind: 'book' }, { save })

    // 3. Check: the plans come first, with where they are, and every line after them is full
    const [first, ...rest] = everything()
    expect(first).toEqual([bookWords.plans.name, '10 of 12', bookWords.plans.gives, 'They’re on the board in the post office.'])
    expect(rest.slice(0, bookRows.length - 1).every(([, many]) => many!.startsWith('All '))).toBe(true)
  })

  it('says kindly that there is more when something is added, and takes nothing back', () => {
    // 1. Set up: somebody who had all of it before the last two plans went up
    const save = played('more-now')

    // 2. Do one thing: open it
    openPage({ kind: 'book' }, { save })

    // 3. Check: two short, and every plastic still theirs
    expect(howFull(village, save)).toBe('more-now')
    expect(screen.getByText('There’s more now.')).toBeDefined()
    expect(screen.getByText(`${inTheBook(village) - 2} of ${inTheBook(village)}`)).toBeDefined()
    expect(plastics()).toEqual(['WoodYours', 'SilkYours', 'GlowYours', 'BrassYours'])
  })

  it('keeps a plastic you have earned from the moment you see it, and you can put it on', () => {
    // 1. Set up: somebody who has done all of it, with nothing written down about any plastic, looking at the page
    const all = played('all-of-it')
    const { shown } = openPage({ kind: 'book' }, { save: { ...all, seen: all.seen.filter(id => !id.startsWith('shell-')) } })
    const kept = shown().save.seen.filter(id => id.startsWith('shell-'))

    // 2. Do one thing: go to the shells from there, and put the brass one on
    press('Shells')
    press('Try them on')
    fireEvent.click(screen.getByRole('radio', { name: 'Brass' }))
    press('Keep it on')

    // 3. Check: all four were kept, and you are wearing it
    expect(kept).toEqual(['shell-wood', 'shell-silk', 'shell-glow', 'shell-brass'])
    expect(getPrefs().shell).toBe('brass')
  })
})
