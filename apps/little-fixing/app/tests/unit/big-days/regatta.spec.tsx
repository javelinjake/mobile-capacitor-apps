import type { Save } from '@ld/little-fixing-core'
import { bigDaySoFar, bigDayWords, chipsWords, regattaGame as game, slipWords } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFollowedFocus } from '@/features/big-days/use-followed-focus'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { places } from '@/world/places'
import { standInCanvas } from '../canvas'
import { gameWith, openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  updatePrefs({ isSteady: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const HERE = { room: 'harbour', at: { x: 26, y: 18 }, facing: 'up' } as const
const words = bigDayWords.regatta!
const opened = (save: Partial<Save> = {}) => openPage({ kind: 'big-day', day: 'regatta' }, { save: { day: 27, minute: 11 * 60 + 5, open: ['home', 'street', 'harbour'], ...save }, here: HERE })
type Page = ReturnType<typeof opened>

const HULL_NAMES: Record<game.HullId, RegExp> = { wide: /^Wide/, long: /^Long/, twin: /^Two/ }
const WEIGHT_NAMES: Record<game.WeightAt, string> = { front: 'Front', middle: 'Middle', back: 'Back' }
const SAIL_NAMES: Record<game.SailSet, string> = { in: 'In', half: 'Half out', out: 'Out' }

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const choose = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }))
const chosen = (group: string) => within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { checked: true }).textContent
const how = ({ shown }: Page) => shown().save.bigDays.regatta
const arrow = (page: Page, key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })
const saying = () => screen.getByRole('status').textContent
/** The words it is saying, out of any that it could have been. */
const hears = (line: { words: string }) => expect(saying()).toContain(line.words)

function getReady({ hull, weight }: game.Boat) {
  choose(HULL_NAMES[hull])
  choose(WEIGHT_NAMES[weight])
  press('Ready!')
}

/** One heat, from the flag to the last boat in. */
function sailIt(sail: game.SailSet) {
  choose(SAIL_NAMES[sail])
  press('Let go!')
  press('Skip')
}

function sailThemAll(sails: readonly game.SailSet[]) {
  for (const [heat, sail] of sails.entries()) {
    sailIt(sail)
    press(heat < 2 ? 'Next heat' : 'The prizes')
  }
}

/** The save with the worst boat for the day in it, and every sail wrong. */
function wrongIn({ water, winds }: game.Regatta): { boat: game.Boat, sails: game.SailSet[] } {
  const best = game.bestFor(water)
  return {
    boat: { hull: game.HULLS.find(hull => hull !== best.hull)!, weight: game.WEIGHTS.find(weight => weight !== best.weight)! },
    sails: winds.map(wind => game.SAILS.find(sail => sail !== game.sailFor(wind))!),
  }
}

/** Two rows, and an arrow to press. */
function Rows({ outlined }: { outlined: string }) {
  const follow = useFollowedFocus(outlined)
  return (
    <div className="lf-matted">
      <button type="button" onClick={follow}>arrow</button>
      {['hull', 'nut'].map(row => <button key={row} type="button" data-picked={row === outlined || undefined}>{row}</button>)}
    </div>
  )
}

describe('the Regatta', () => {
  it('is won by somebody who asks Mags, looks at the flag, and never hurries', () => {
    // 1. Set up: the boat Mags says, and the sail for every flag
    const page = opened()
    const regatta = game.regattaFor(page.shown().save)
    press('Ask Mags')
    hears(slipWords.hints[regatta.water])

    // 2. Do one thing: sail all three heats
    getReady(game.bestFor(regatta.water))
    sailThemAll(regatta.winds.map(game.sailFor))

    // 3. Check: the cup, which has something said about it, and it is an hour later
    expect(how(page)).toMatchObject({ went: 'cup', place: 1 })
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.minute).toBe(12 * 60 + 5)
  })

  it('gives the chips to somebody who gets all of it wrong, and that is an ending as well', () => {
    // 1. Set up: the wrong boat for the water, with the nut at the wrong end
    const page = opened()
    const { boat, sails } = wrongIn(game.regattaFor(page.shown().save))

    // 2. Do one thing: sail it, with the sail wrong every time
    getReady(boat)
    sailThemAll(sails)

    // 3. Check: last, and the first thing said is what is said to whoever is last
    expect(how(page)?.went).toBe('chips')
    expect(page.shown().line?.words).toBe(words.ends.chips!.says[0]!.words)
  })

  it('starts with the hull you printed on the boat, and has the other two in a bucket', () => {
    // 1. Set up: somebody who printed the two hulls, and somebody who printed nothing
    opened({ bigDays: { regatta: { year: 0, went: 'chips', made: { year: 1, item: 'hull-twin' } } } })
    const yours = [chosen('Hull'), screen.getByRole('radio', { name: HULL_NAMES.long }).textContent]
    cleanup()

    // 2. Do one thing: open it with nothing
    opened()

    // 3. Check: yours is on it, and nobody who has none is told so on every button
    expect(yours).toEqual(['Twoyours', 'Longbucket'])
    expect(chosen('Hull')).toBe('Wide')
  })

  it('costs nothing to look at until you let go, and remembers how it would end after that', () => {
    // 1. Set up: one page shut at the slip, and one shut after the first heat
    const looked = opened()
    choose(HULL_NAMES.long)
    act(() => looked.session.pressB())
    const before = how(looked)
    cleanup()
    const page = opened()
    press('Ready!')
    sailIt('half')

    // 2. Do one thing: wander off
    act(() => page.session.pressB())

    // 3. Check: the first has not been to it, and the second has, with Mags sailing the rest
    expect(before).toBeUndefined()
    expect(how(page)).toMatchObject({ went: game.howItWent(page.shown().save, game.regattaFor(page.shown().save), { hull: 'wide', weight: 'middle' }, ['half']).went })
  })

  it('ends as it went when you go in the middle of the last heat, with nobody saying they will sail it for you', () => {
    // 1. Set up: the right boat, the first two heats sailed to the flag, and the last one off
    const page = opened()
    const regatta = game.regattaFor(page.shown().save)
    const [one, two, three] = regatta.winds.map(game.sailFor)
    getReady(game.bestFor(regatta.water))
    for (const sail of [one!, two!]) {
      sailIt(sail)
      press('Next heat')
    }
    choose(SAIL_NAMES[three!])
    press('Let go!')

    // 2. Do one thing: wander off before anybody is in
    press('Wander off')

    // 3. Check: it is the cup, with Kit’s line and the words for it, and an hour has gone by
    const table = game.standings(page.shown().save, regatta, game.bestFor(regatta.water), [one!, two!, three!])
    expect(how(page)?.went).toBe('cup')
    expect(page.shown().line?.words).toBe(chipsWords[table.at(-1)!.who as keyof typeof chipsWords].words)
    expect(page.shown().save.minute).toBe(12 * 60 + 5)
  })

  it('has a list of all six after every heat, with yours marked, in the order they stand', () => {
    // 1. Set up: a boat on the line
    const page = opened()
    const { save } = page.shown()
    const regatta = game.regattaFor(save)
    const boat = game.bestFor(regatta.water)
    getReady(boat)
    const sail = game.sailFor(regatta.winds[0]!)

    // 2. Do one thing: sail the first heat
    sailIt(sail)

    // 3. Check: the same six, in the same order, with the same points
    const rows = within(screen.getByRole('list', { name: 'Points so far' })).getAllByRole('listitem').map(row => row.textContent)
    expect(rows).toEqual(game.standings(save, regatta, boat, [sail]).map(({ who, points }, index) => `${index + 1} ${who === 'you' ? 'You' : who}${points}`))
  })

  it('can be watched one thing at a time when nothing is to move by itself', () => {
    // 1. Set up: the lights steady, and a heat just begun
    const page = opened()
    const regatta = game.regattaFor(page.shown().save)
    getReady(game.bestFor(regatta.water))
    press('Let go!')
    const heard = [saying()]

    // 2. Do one thing: ask what happened next until they are all in
    while (screen.queryByRole('button', { name: 'And then?' })) {
      press('And then?')
      heard.push(saying())
    }

    // 3. Check: something new every time, and then how you did
    const moments = game.momentsOf(game.heatFor(page.shown().save, regatta, 0, game.bestFor(regatta.water), 'half'))
    expect(heard).toHaveLength(moments.length + 1)
    expect(new Set(heard).size).toBe(heard.length)
    expect(heard.at(-1)).toMatch(/^You came /)
  })

  it('goes by itself when you let it, with something to shout and nothing to win by shouting', () => {
    // 1. Set up: the lights as they come, and a clock to wind on
    updatePrefs({ isSteady: false })
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    const page = opened()
    press('Ready!')
    press('Let go!')
    const expected = game.standings(page.shown().save, game.regattaFor(page.shown().save), { hull: 'wide', weight: 'middle' }, ['half'])

    // 2. Do one thing: shout, all the way down, until it is over
    const shout = screen.getByRole('button', { name: 'Shout!' })
    let frames = 0
    while (shout.isConnected && frames < 60 * 40) {
      if (frames % 60 === 0)
        fireEvent.click(shout)
      act(() => vi.advanceTimersByTime(16))
      frames++
    }

    // 3. Check: it took as long as a race takes, and it is the same six in the same order
    const rows = within(screen.getByRole('list', { name: 'Points so far' })).getAllByRole('listitem').map(row => row.textContent)
    expect(frames / 60).toBeGreaterThan(12)
    expect(frames / 60).toBeLessThan(21)
    expect(rows[0]).toContain(expected[0]!.who === 'you' ? 'You' : expected[0]!.who)
  })

  it('can be sailed with nothing but A and the arrows, and A is only ever one button', () => {
    // 1. Set up: the page, and what A would press, at every step
    const page = opened()
    const pressA = () => {
      const button = mainButton(page.container, LOOK_FIRST)!
      const says = button.textContent
      fireEvent.click(button)
      return says
    }

    // 2. Do one thing: a long hull with the nut at the back, a word with Mags, and the sail let out
    const start = chosen('Hull')
    arrow(page, start === 'Wide' ? 'ArrowRight' : 'ArrowLeft')
    arrow(page, 'ArrowDown')
    arrow(page, 'ArrowRight')
    const got = [chosen('Hull'), chosen('Where the nut goes')]
    arrow(page, 'ArrowDown')
    const pressed = [pressA()]
    arrow(page, 'ArrowRight')
    pressed.push(pressA())
    arrow(page, 'ArrowRight')
    const sail = chosen('How to set the sail')
    pressed.push(pressA(), pressA())

    // 3. Check: that boat, that sail, and off it went
    expect(got).toEqual(['Long', 'Back'])
    expect(sail).toBe('Out')
    expect(pressed).toEqual(['Ask Mags', 'Ready!', 'Let go!', 'And then?'])
  })

  it('takes the keyboard with it as the arrows move, so that Enter presses whatever has the outline', () => {
    // 1. Set up: the slip, with the keyboard on the first row
    const page = opened()
    const focused = () => document.activeElement?.textContent

    // 2. Do one thing: along the hulls, down to the nut, down to Mags, and along to the start
    const went = ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowRight'].map((key) => {
      arrow(page, key)
      return focused()
    })

    // 3. Check: it was on each of them
    expect(went).toEqual(['Long', 'Middle', 'Ask Mags', 'Ready!'])
  })

  it('takes the keyboard along even when the picture moves before the arrow gets there', () => {
    // 1. Set up: a page with a hull and a nut on it, and the outline on the hull
    const { container, rerender } = render(<Rows outlined="hull" />)
    const [arrowPressed] = container.querySelectorAll('button')

    // 2. Do one thing: press an arrow, have the page drawn again for the water, and then have the outline move
    fireEvent.click(arrowPressed!)
    rerender(<Rows outlined="hull" />)
    rerender(<Rows outlined="nut" />)

    // 3. Check: the keyboard is on the nut
    expect(document.activeElement?.textContent).toBe('nut')
  })

  it('has Kit say who gets the chips, unless it is you, and then you are told', () => {
    // 1. Set up: the best boat there is and the worst, each with all three heats behind it
    const { save } = opened().shown()
    const regatta = game.regattaFor(save)
    const boats: game.Boat[] = game.HULLS.flatMap(hull => game.WEIGHTS.map(weight => ({ hull, weight })))
    const lastWith = (boat: game.Boat, sails: game.SailSet[]) => game.standings(save, regatta, boat, sails).at(-1)!.who
    const best = regatta.winds.map(wind => game.sailFor(wind))
    const worst = regatta.winds.map(wind => game.SAILS.find(sail => sail !== 'half' && sail !== game.sailFor(wind))!)
    const slow = boats.find(boat => lastWith(boat, worst) === 'you')!
    const over = (boat: game.Boat, sails: game.SailSet[]) => bigDaySoFar(save, 'regatta', game.howItWent(save, regatta, boat, sails), { bookmark: game.asBookmark(boat, sails), isOver: true })

    // 2. Do one thing: ask for what Kit says before the prizes
    const [said, unsaid] = [bigDayWords.regatta!.first!(over(game.bestFor(regatta.water), best)), bigDayWords.regatta!.first!(over(slow, worst))]

    // 3. Check: one line about whoever it was, and nothing at all about you
    expect(said).toEqual([chipsWords[lastWith(game.bestFor(regatta.water), best) as keyof typeof chipsWords]])
    expect(said[0]!.who).toBe('Kit')
    expect(unsaid).toEqual([])
  })

  it('puts the cup on top of the cupboard in your room, if you won it', () => {
    // 1. Set up: the day after, for somebody who won it and somebody who did not
    const cup = places.bedroom.sprites.find(({ name }) => name === 'regatta-cup')!
    const momentOf = (went: string) => ({ save: gameWith({ day: 28, bigDays: { regatta: { year: 1, went } } }).getShown().save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } })

    // 2. Do one thing: look at the top of the cupboard
    const shown = ['cup', 'placed'].map(went => cup.now!(momentOf(went)))

    // 3. Check: it is there, and it is not
    expect(shown).toEqual(['still', null])
  })
})
