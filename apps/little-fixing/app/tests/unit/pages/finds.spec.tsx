import { DUCKS, finds, findWords } from '@ld/little-fixing-core'
import { useNativeFeel } from '@ld/native/react'
import { cleanup, fireEvent, renderHook, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { haptics } from '@/lib/feedback'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const been = { day: 9, taken: [], bits: 2 }

describe('the tray of finds', () => {
  it('has a space for all twenty-four, in four rows, and says how many are in it', () => {
    // 1. Set up: a goose and a brass ring
    openPage({ kind: 'finds' }, { save: { beach: been, finds: { 'plastic-goose': 1, 'brass-ring': 1 } } })

    // 2. Do one thing: read the tray
    const rows = screen.getAllByRole('list').map(row => within(row).getAllByRole('button').map(button => button.getAttribute('aria-label')))

    // 3. Check: four rows of six, two of them with a name, and the rest only a space
    expect(rows.map(row => row.length)).toEqual([6, 6, 6, 6])
    expect(rows.flat().filter(name => name !== 'Not found yet')).toEqual([findWords['plastic-goose']!.name, findWords['brass-ring']!.name])
    screen.getByText('2 of 24')
  })

  it('is felt once when you tap a space', () => {
    // 1. Set up: the tray, in an app where every button is felt when it is pressed
    openPage({ kind: 'finds' }, { save: { beach: been, finds: { 'plastic-goose': 1 } } })
    const { unmount } = renderHook(() => useNativeFeel(haptics))
    const buzzes = vi.fn(() => true)
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as Navigator, { vibrate: buzzes }))

    // 2. Do one thing: tap the goose
    press(findWords['plastic-goose']!.name)

    // 3. Check: one
    unmount()
    vi.unstubAllGlobals()
    expect(buzzes).toHaveBeenCalledTimes(1)
  })

  it('says a line about one you have, and how many of it if there are more', () => {
    // 1. Set up: three geese and one bell
    openPage({ kind: 'finds' }, { save: { beach: been, finds: { 'plastic-goose': 3, 'quiet-bell': 1 } } })
    press(findWords['quiet-bell']!.name)
    const bell = screen.queryByText(/^You have/)

    // 2. Do one thing: tap the goose
    press(findWords['plastic-goose']!.name)

    // 3. Check: no counting to one, and then its name, its line, and that there are three
    expect(bell).toBeNull()
    screen.getByRole('heading', { name: findWords['plastic-goose']!.name })
    screen.getByText(findWords['plastic-goose']!.line)
    screen.getByText('You have 3.')
  })

  it('never says what one you have not found is, or that you ought to', () => {
    // 1. Set up: an empty tray
    openPage({ kind: 'finds' }, { save: { beach: been } })
    const spaces = screen.getAllByRole('button', { name: 'Not found yet' })

    // 2. Do one thing: tap every space
    const said = spaces.map((space) => {
      fireEvent.click(space)
      return screen.getByRole('dialog').textContent ?? ''
    })

    // 3. Check: twenty-four of them, and no name given away
    expect(said).toHaveLength(finds.length)
    expect(said.filter(words => finds.some(({ id }) => words.includes(findWords[id]!.name)))).toEqual([])
  })
})

describe('the way to the tray', () => {
  it('is a button in the notebook once you have picked something up, and not before', () => {
    // 1. Set up: a notebook before you have ever been to the beach
    openPage({ kind: 'notebook' })
    const before = screen.queryByRole('button', { name: 'Finds' })
    cleanup()

    // 2. Do one thing: open one after
    openPage({ kind: 'notebook' }, { save: { beach: been } })

    // 3. Check: only the second has it, and there are still four tabs
    expect(before).toBeNull()
    screen.getByRole('button', { name: 'Finds' })
    expect(screen.getAllByRole('radio')).toHaveLength(4)
  })

  it('has nothing to do with the ducks you win on the pier: none is in the tray, or brings its button into the notebook', () => {
    // 1. Set up: a bath full of ducks, and nobody has been to the beach
    const save = { finds: Object.fromEntries(DUCKS.map(({ id }) => [id, 1])) }
    openPage({ kind: 'notebook' }, { save })
    const finds = screen.queryByRole('button', { name: 'Finds' })
    cleanup()

    // 2. Do one thing: open the tray
    openPage({ kind: 'finds' }, { save })

    // 3. Check: no button, and twenty-four spaces with nothing in them
    expect(finds).toBeNull()
    screen.getByText('0 of 24')
    expect(screen.getAllByRole('button', { name: 'Not found yet' })).toHaveLength(24)
  })

  it('goes back to the tab you came from', () => {
    // 1. Set up: the notebook at the map, and then the tray
    const { shown } = openPage({ kind: 'notebook' }, { save: { beach: been } })
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }))
    press('Finds')
    const there = shown().page?.kind

    // 2. Do one thing: go back
    press('Back to the notebook')

    // 3. Check: the map again
    expect(there).toBe('finds')
    expect(screen.getByRole('radio', { name: 'Map' }).getAttribute('aria-checked') ?? String((screen.getByRole('radio', { name: 'Map' }) as HTMLInputElement).checked)).toBe('true')
  })
})
