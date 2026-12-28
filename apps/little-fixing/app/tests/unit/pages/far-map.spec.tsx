import type { Save } from '@ld/little-fixing-core'
import { farGifts, farPlaces, farWords, sendingWords, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FAR_MAP, HOME_PIN, paintFarMap } from '@/world/art/far-map'
import { places } from '@/world/places'
import { withFarMapSprite } from '@/world/places/far-map'
import { winterSave } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(cleanup)

const AT_THE_MAP = { room: 'post-office', at: { x: 3, y: 5 }, facing: 'down' } as const
const read = (...ids: string[]) => ids.map(id => ({ id, day: 60, isRead: true as const }))
/** The ferry hut and the bakery have written, and the map is up. */
const theMap = (patch: Partial<Save> = {}, ...more: string[]) => openPage({ kind: 'far-map' }, { save: winterSave([], { day: 66, cash: 3000, letters: read('away:1', 'away:3', 'postcard:1:neat:1', 'idea:printers', ...more), ...patch }), here: AT_THE_MAP })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const spool = (name: RegExp) => screen.getByRole<HTMLInputElement>('checkbox', { name })

describe('pat’s map', () => {
  it('lists everywhere that has written, with what a printer costs, and never says who has not', () => {
    // 1. Set up: two letters read, and twenty-two places nobody has heard of

    // 2. Do one thing: look at the map
    theMap()

    // 3. Check: two places with a price each, and nothing about the rest but how many there are
    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['The ferry hutHasn’t got one. £1,100.', 'The bakeryHasn’t got one. £1,000.'])
    screen.getByText('0 of 24')
    screen.getByRole('img', { name: 'Pat’s map, with wool to 0 of 24 places.' })
  })

  it('sends one with the spools you picked, and shows you the wool going on', () => {
    // 1. Set up: the bakery, picked off the list, with nothing in the crate
    const { shown, container } = theMap()
    press(/The bakery/)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Pick a spool' }).disabled).toBe(true)

    // 2. Do one thing: put two spools in, and send it
    fireEvent.click(spool(/PLA/))
    fireEvent.click(spool(/TPU/))
    expect(spool(/Nylon/).disabled).toBe(true)
    press('Send it, £1,036')

    // 3. Check: paid for, on its way, and one bit of wool on the map
    expect([shown().save.cash, shown().save.sent]).toEqual([1964, [{ place: 'bakery', day: 66, spools: ['PLA', 'TPU'] }]])
    screen.getByText(sendingWords.sent('the bakery'))
    screen.getByText('One’s on its way.')
    expect(container.querySelectorAll('.lf-far-wool[data-new]')).toHaveLength(1)
  })

  it('says what it would cost, and has nothing to press but Back, when you have not got it', () => {
    // 1. Set up: somebody with £300
    const { shown } = theMap({ cash: 300 })

    // 2. Do one thing: look at the bakery
    press(/The bakery/)

    // 3. Check: the price, one way out, and the money still there
    expect(screen.getByRole('status').textContent).toBe('It’ll be £1,000. That’s mostly the journey.')
    expect(screen.queryByRole('button', { name: /Send|Pick/ })).toBeNull()
    press('Back')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /The bakery/ }))
    expect(shown().save.cash).toBe(300)
  })

  it('remembers what each of them made, and that they could use another', () => {
    // 1. Set up: a printer at the bakery that has been written about
    theMap({ sent: [{ place: 'bakery', day: 61, spools: ['PLA'] }] }, 'print:bakery:1:hoped')
    const made = `They made ${farWords.bakery!.made.hoped}.`
    screen.getByText(made)

    // 2. Do one thing: look at the bakery
    press(/The bakery/)

    // 3. Check: the same words, and room for a second
    screen.getByText(made)
    screen.getByText(sendingWords.another)
    screen.getByRole('button', { name: 'Pick a spool' })
  })
})

describe('the easel in the post office', () => {
  it('is not there until the letter that asks, and then has a look for whoever has wool', () => {
    // 1. Set up: the easel, and three villages: before the letter, after it, and with one sent to the second place
    const easel = withFarMapSprite(places)['post-office'].sprites.find(({ name }) => name === 'far-map')!
    const saves = [{ letters: [], sent: [] }, { letters: read('idea:printers'), sent: [] }, { letters: read('idea:printers'), sent: [{ place: farPlaces[1]!.id, day: 60, spools: ['PLA'] }] }]

    // 2. Do one thing: ask what it looks like in each
    const looks = saves.map(save => easel.now!({ save } as never))

    // 3. Check: nothing, no wool, and wool to the second
    expect(looks).toEqual([null, '0'.repeat(24), `01${'0'.repeat(22)}`])
    expect([paintFarMap([]).width, paintFarMap([]).height]).toEqual([34, 44])
  })

  it('has every pin on the sheet, and none of them on top of home', () => {
    // 1. Set up: how near two pins can be before a thumb-sized eye cannot tell them apart
    const NEAR = 4

    // 2. Do one thing: measure from home to each
    const far = farPlaces.map(({ at: [x, y] }) => Math.hypot(x - HOME_PIN.x, y - HOME_PIN.y))

    // 3. Check: all clear of it, and all on the map
    expect(Math.min(...far)).toBeGreaterThan(NEAR)
    expect(farPlaces.every(({ at: [x, y] }) => x > 1 && y > 1 && x < FAR_MAP.width - 2 && y < FAR_MAP.height - 2)).toBe(true)
  })
})

describe('what comes for your shelf', () => {
  it('says who made it', () => {
    // 1. Set up: a shelf up, and the lighthouse’s second letter read
    const { shown } = openPage({ kind: 'home-shelf' }, { save: winterSave([], { letters: read('print:lighthouse:1:next'), rewards: ['home-shelf'], sent: [{ place: 'lighthouse', day: 58, spools: ['PLA'] }] }) })

    // 2. Do one thing: put up what is there
    press(/^Stub Point/)

    // 3. Check: it is the very small lighthouse, it says where it came from, and it is not for sale anywhere
    screen.getByText('They made it at the lighthouse')
    expect(shown().save.homeShelf[0]).toBe('far-lighthouse')
    expect(farGifts.every(({ id }) => !village.everyday.some(one => one.id === id))).toBe(true)
  })
})
