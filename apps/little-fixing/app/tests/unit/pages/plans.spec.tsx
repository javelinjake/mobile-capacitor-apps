import type { Save } from '@ld/little-fixing-core'
import { arePlansOut, isBuilt, plans, planWords, soFarOn } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { winterSave } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(cleanup)

const AT_THE_BOARD = { room: 'post-office', at: { x: 8, y: 5 }, facing: 'down' } as const
const board = (patch: Partial<Save> = {}, plan?: 'bench' | 'plinth') => openPage({ kind: 'plans', ...plan && { plan } }, { save: winterSave([], { cash: 400, ...patch }), here: AT_THE_BOARD })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const choose = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }))
const { bench } = planWords
/** Every piece of it printed, and none of it in. */
const benchPrinted = { money: 0, prints: 0, made: plans[0]!.pieces }

describe('the board in the post office', () => {
  it('has all twelve on it, with what each takes, and how many are built', () => {
    // 1. Set up: a morning in January with nothing begun but the bench, which is done

    // 2. Do one thing: look at the board
    const { shown } = board({ plans: { bench: { ...benchPrinted, money: 120, prints: 6, day: 50 } } })

    // 3. Check: a button for each, one of them built, and the rest saying what they need
    const said = screen.getAllByRole('listitem').map(({ textContent }) => textContent)
    expect(arePlansOut(shown().save)).toBe(true)
    expect(said).toHaveLength(12)
    expect(said[0]).toBe(`${bench.name}Built`)
    expect(said[1]).toMatch(/£500 and 4 prints/)
    screen.getByText('1 of 12')
  })

  it('takes you from pegs and string to a bit of money, and stays open while you do', () => {
    // 1. Set up: the bench, picked off the board
    const { shown } = board()
    press(new RegExp(bench.name))
    screen.getByText(bench.about)

    // 2. Do one thing: peg it out, and put in twenty pounds
    press('Put in pegs and string')
    choose('£20')
    press('Put in £20')

    // 3. Check: the twenty has gone from you to the bench, the page says so, and it is still there to go back from
    expect([shown().save.cash, soFarOn(shown().save, 'bench').money]).toEqual([380, 20])
    expect([...screen.getByRole('status').children].map(({ textContent }) => textContent)).toEqual(['£20 of £450', '0 of 6 prints'])
    press('Back')
    screen.getByRole('dialog', { name: 'The village plans' })
  })

  it('puts you back on the plan you were looking at, for whoever is not using a finger', () => {
    // 1. Set up: the bench’s own page
    board()
    press(new RegExp(bench.name))

    // 2. Do one thing: go back to the board
    press('Back')

    // 3. Check: the bench’s button is the one you are on
    expect(document.activeElement).toBe(screen.getByRole('button', { name: new RegExp(bench.name) }))
  })
})

describe('at the place where one is going up', () => {
  it('builds one that has had all it needs since before it cost less, and asks for nothing', () => {
    // 1. Set up: a bench from an old village, with all of it in and nobody told, and nothing in the tin
    const { shown } = board({ cash: 0, plans: { bench: { ...benchPrinted, money: plans[0]!.money, prints: 6 } } }, 'bench')
    expect(screen.queryByRole('radio')).toBeNull()

    // 2. Do one thing: press the only thing there is to press
    press('Build it')

    // 3. Check: it is up, it cost nothing, and the page has shut to show you
    expect([isBuilt(shown().save, 'bench'), shown().save.cash, shown().page]).toEqual([true, 0, null])
  })

  it('puts in what is in your bag with the money, and shuts to show you once it is all there', () => {
    // 1. Set up: a bench with every print in your bag and no money in
    const { shown } = board({ cash: 500, plans: { bench: benchPrinted } }, 'bench')
    choose('£450')

    // 2. Do one thing: put it all in
    press('Put in £450 and 6 prints')

    // 3. Check: built, with the page away and somebody saying so
    expect(isBuilt(shown().save, 'bench')).toBe(true)
    expect([shown().page, shown().line?.words]).toEqual([null, bench.built])
  })

  it('has something else to press when you have nothing to put in: laying some out', () => {
    // 1. Set up: pegs, and not a penny
    const { shown } = board({ cash: 0, plans: { bench: { money: 0, prints: 0 } } }, 'bench')

    // 2. Do one thing: press the only filled button there is
    press('Print some')

    // 3. Check: a plate for the bench is open
    expect(shown().page).toMatchObject({ kind: 'plate', box: 'plan-bench' })
  })

  it('lets you say what goes on the plinth, and changes nothing else', () => {
    // 1. Set up: the plinth, pegged out, with nothing chosen
    const { shown } = board({ plans: { plinth: { money: 0, prints: 0 } } }, 'plinth')

    // 2. Do one thing: pick the cat
    choose(/A cat/)

    // 3. Check: it is to be a cat, and nothing has been spent
    expect(soFarOn(shown().save, 'plinth')).toMatchObject({ choice: 'cat', money: 0 })
    expect(shown().save.cash).toBe(400)
  })
})

describe('somebody with a question, half way', () => {
  it('asks on the page once it is half built, and lets you think again after it is done', () => {
    // 1. Set up: a bandstand with only pegs in, half built, and done
    const { money, pieces } = plans.find(({ id }) => id === 'bandstand')!
    const all = Object.values(pieces).reduce((sum, count) => sum + count, 0)
    const page = (soFar: Save['plans'][string]) => {
      cleanup()
      const { shown } = openPage({ kind: 'plans', plan: 'bandstand' }, { save: winterSave([], { cash: 400, plans: { bandstand: soFar } }), here: AT_THE_BOARD })
      return shown
    }
    page({ money: 0, prints: 0 })
    const before = screen.queryByText('What’s to go on the roof?')
    page({ money, prints: 0 })

    // 2. Do one thing: say stars, and then, when it is up, stripes
    const isEitherPicked = screen.getAllByRole('radio', { name: /Stars|Stripes/ }).some(radio => (radio as HTMLInputElement).checked)
    choose(/Stars/)
    const picked = (screen.getByRole('radio', { name: /Stars/ }) as HTMLInputElement).checked
    const shown = page({ money, prints: all, day: 50, turn: 'stars' })
    choose(/Stripes/)

    // 3. Check: nobody asked too early, nothing was picked for you, and both answers were taken
    expect([before, isEitherPicked, picked]).toEqual([null, false, true])
    expect(soFarOn(shown().save, 'bandstand').turn).toBe('stripes')
  })
})
