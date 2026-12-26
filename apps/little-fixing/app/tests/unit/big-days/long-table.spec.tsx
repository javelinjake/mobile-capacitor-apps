import type { AreaId } from '@ld/little-fixing-core'
import { bigDayWords, longTableGame as game, village, yearOf } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { marbleWords } from '@/features/big-days/long-table/words'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  updatePrefs({ isSteady: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'long-table' } as const
const HERE = { room: 'harbour', at: { x: 32, y: 21 }, facing: 'up' } as const
const save = { day: 13, minute: 18 * 60 + 5, open: ['home', 'street', 'harbour'] as const }
const opened = () => openPage(PAGE, { save: { ...save, open: [...save.open] }, here: HERE })
type Page = ReturnType<typeof opened>

/** A village where Kit’s table is one of the low ones, so that there is somewhere for the gravy to stop. */
const SEED_WITH_A_DIP = Array.from({ length: 50 }, (_, seed) => seed + 1).find((seed) => {
  const { bet, needs } = game.longTableFor({ seed, day: save.day })
  return needs[bet]! > 0
})!

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const words = bigDayWords['long-table']!
const how = ({ shown }: Page) => shown().save.bigDays['long-table']

/** Puts what each table needs under it, from left to right, as somebody would who had read the row. */
function levelIt(page: Page, needs = game.longTableFor(page.shown().save).needs) {
  needs.forEach((need, index) => {
    if (index > 0)
      press('The table to the right')
    for (let ring = 0; ring < need; ring++)
      press('Put a ring under')
  })
}

describe('the Long Table', () => {
  it('gets the gravy from one end to the other when every table is level', () => {
    // 1. Set up: the row, levelled
    const page = opened()
    levelIt(page)

    // 2. Do one thing: pour, and sit down
    press('Pour the gravy')
    press('Sit down and eat')

    // 3. Check: it went the best way it can, Mags shouts about it, and it is most of an hour later
    expect(page.shown().page).toBeNull()
    expect(how(page)).toEqual({ year: 1, went: 'gravy' })
    expect(page.shown().line?.words).toBe(words.ends.gravy!.says[0]!.words)
    expect(page.shown().save.minute).toBe(save.minute + 40)
  })

  it('has the marble say which way is down, and stay where it is once nothing is', () => {
    // 1. Set up: the row as it comes, and the marble let go at the first table that has a lower one after it
    const page = opened()
    const row = game.longTableFor(page.shown().save)
    const tops = game.topsOf(row, game.NO_RINGS)
    const from = tops.findIndex((top, index) => index < tops.length - 1 && tops[index + 1]! < top)
    for (let table = 0; table < from; table++)
      press('The table to the right')
    press('Let the marble go')
    const first = screen.getByText(/The marble|It ran|It rocks|It doesn’t/).textContent
    cleanup()

    // 2. Do one thing: level it all, and let it go again
    levelIt(opened())
    press('Let the marble go')

    // 3. Check: it ran off to the right, and then it did not
    expect(first).toMatch(/^It ran right and stopped by table \d/)
    expect(screen.getByText('It doesn’t move. It sits there, being a marble. That’s every table level.')).toBeTruthy()
  })

  it('stops the gravy in front of somebody when it is not level, and settles Kit’s bet', () => {
    // 1. Set up: nothing under any of them
    const page = opened()
    const row = game.longTableFor(page.shown().save)
    const { at, isOver } = game.pour(game.topsOf(row, game.NO_RINGS))

    // 2. Do one thing: pour it anyway
    press('Pour the gravy')
    press('Sit down and eat')

    // 3. Check: it is written down where, and whether Kit said so, and Kit has something to say about it either way
    const isKits = at === row.bet && !isOver
    expect(how(page)).toEqual({ year: 1, went: 'spilt', place: at + 1, answer: isKits ? 'kit' : 'nobody' })
    expect(page.shown().line?.words).toBe(words.answers![isKits ? 'kit' : 'nobody']![0]!.words)
  })

  it('always has "Close enough", and then it is a beer mat’s job', () => {
    // 1. Set up: the row, with nothing done to it
    const page = opened()

    // 2. Do one thing: decide that it will do
    press('Close enough')

    // 3. Check: that is a way for it to go as well, and nobody minds
    expect(how(page)).toEqual({ year: 1, went: 'mats' })
    expect(page.shown().line?.words).toBe(words.ends.mats!.says[0]!.words)
  })

  it('can be played with nothing but A and the arrows, and has one button for A', () => {
    // 1. Set up: the page, and what the arrows do
    const page = opened()
    const arrow = (key: string) => fireEvent.keyDown(page.container.querySelector('[data-arrows]')!, { key })

    // 2. Do one thing: go one to the right, put two rings under it, take one out, and press A
    arrow('ArrowRight')
    arrow('ArrowUp')
    arrow('ArrowUp')
    arrow('ArrowDown')
    const main = mainButton(page.container, LOOK_FIRST)

    // 3. Check: there is one ring under the second table, eleven left, and A is the marble
    expect(screen.getByRole('group', { name: 'Table 2' }).textContent).toContain('1 ring11 left')
    expect(main?.textContent).toBe('Let the marble go')
  })

  it('has A sit you down once it is poured, and nothing else for A to be in two minds about', () => {
    // 1. Set up: the row as it comes, poured
    const page = opened()
    press('Pour the gravy')

    // 2. Do one thing: press A
    const main = mainButton(page.container, LOOK_FIRST)
    fireEvent.click(main ?? page.container)

    // 3. Check: that was the way to the table, and the page has gone
    expect(main?.textContent).toBe('Sit down and eat')
    expect(page.shown().page).toBeNull()
  })

  it('has Enter sit you down once the jug has stopped, and not before', () => {
    // 1. Set up: a jug that takes its time, and the keyboard on "Pour the gravy"
    updatePrefs({ isSteady: false })
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(frame => frames.push(frame))
    const page = opened()
    screen.getByRole('button', { name: 'Pour the gravy' }).focus()
    press('Pour the gravy')
    const whileItGoes = document.activeElement

    // 2. Do one thing: watch it all the way
    for (let frame = 0; frame < 900; frame++)
      act(() => frames.splice(0).forEach(run => run(frame * 16)))

    // 3. Check: the keyboard was on the page while it went, and is on the button now that there is one
    expect(whileItGoes).toBe(page.container.querySelector('[role="dialog"]'))
    expect(document.activeElement!.textContent).toBe('Sit down and eat')
  })

  it('only has twelve rings, and Noor stops you at four', () => {
    // 1. Set up: a try at a fifth ring under the first table, and then four under each of the next two
    opened()
    for (let ring = 0; ring < 5; ring++)
      press('Put a ring under')
    const atFour = screen.queryByText(/^Four’s as many as Noor will allow/)
    for (let table = 1; table < 3; table++) {
      press('The table to the right')
      for (let ring = 0; ring < 4; ring++)
        press('Put a ring under')
    }
    press('The table to the right')

    // 2. Do one thing: ask for a thirteenth
    press('Put a ring under')

    // 3. Check: both times you are told why, and nothing goes under it
    expect(atFour).not.toBeNull()
    expect(screen.getByRole('group', { name: 'Table 4' }).textContent).toContain('0 rings0 left')
    expect(screen.getByText(/That’s all twelve out/)).toBeTruthy()
  })

  it('ends as it went when B shuts the page after the gravy is poured, and settles Kit’s bet as well', () => {
    // 1. Set up: two of the same evening, both of them poured as it came
    const byTheButton = opened()
    press('Pour the gravy')
    press('Sit down and eat')
    const expected = [how(byTheButton), byTheButton.shown().line?.words, byTheButton.shown().save.minute]
    cleanup()
    const byB = opened()
    press('Pour the gravy')

    // 2. Do one thing: press B
    act(() => byB.session.pressB())

    // 3. Check: no difference at all
    expect([how(byB), byB.shown().line?.words, byB.shown().save.minute]).toEqual(expected)
    expect(expected[0]).toMatchObject({ went: 'spilt' })
  })

  it('has the rings where you left them when the app was shut half way', () => {
    // 1. Set up: one ring under the first table and two under the second, and the app shut
    const before = opened()
    press('Put a ring under')
    press('The table to the right')
    press('Put a ring under')
    press('Put a ring under')
    const left = before.shown().save
    cleanup()

    // 2. Do one thing: open it again that evening
    openPage(PAGE, { save: left, here: HERE })
    press('Let the marble go')

    // 3. Check: nine left, one under the first table, and two under the second
    expect(screen.getByRole('group', { name: 'Table 1' }).textContent).toContain('1 ring9 left')
    press('The table to the right')
    expect(screen.getByRole('group', { name: 'Table 2' }).textContent).toContain('2 rings9 left')
  })

  it('has the gull on whoever is next for gravy, and nobody once it is level', () => {
    // 1. Set up: the row as it comes, and whose table the gravy would stop at
    const page = opened()
    const row = game.longTableFor(page.shown().save)
    const picture = () => screen.getByTestId('big-day-picture').getAttribute('aria-label')!
    const { at } = game.pour(game.topsOf(row, game.NO_RINGS))
    const before = picture()

    // 2. Do one thing: level it
    levelIt(page)

    // 3. Check: he was on a head at that table, and he has gone
    expect(before).toMatch(new RegExp(`There’s a gull on [A-Z][a-z]+’s head, at table ${at + 1}\\.$`))
    expect(picture()).not.toContain('gull')
  })

  it('has somebody wave as the marble goes by them, and nobody when it only went next door', () => {
    // 1. Set up: a row with people at it, and somebody at every place
    const guests = ['Mags', 'Len', 'Dov', 'Kit', 'Bex', 'Noor', 'Fitz', null] as const

    // 2. Do one thing: say where the marble went: three along, three back, one along, and past an empty chair
    const said = [marbleWords(0, 3, false, guests), marbleWords(5, 2, false, guests), marbleWords(0, 1, false, guests), marbleWords(5, 7, false, ['Mags', null, null, null, null, null, null, null])]

    // 3. Check: whoever it went by last, and otherwise nobody
    expect(said.map(words => /(\w+) waved\./.exec(words)?.[1] ?? null)).toEqual(['Dov', 'Kit', null, null])
  })

  it('pays Kit when the gravy stops at the table with the flag on it', () => {
    // 1. Set up: a dip at Kit’s table: everything else level, and no rings under that one
    const page = openPage(PAGE, { save: { ...save, open: [...save.open], seed: SEED_WITH_A_DIP }, here: HERE })
    const { bet, needs } = game.longTableFor(page.shown().save)
    levelIt(page, needs.map((need, table) => table === bet ? 0 : need))

    // 2. Do one thing: pour, and sit down
    press('Pour the gravy')
    const said = screen.getByText(/lies down/).textContent
    press('Sit down and eat')

    // 3. Check: it is noticed as it happens, Kit is the first to speak, and it is remembered
    expect(needs[bet]).toBeGreaterThan(0)
    expect(said).toContain('That’s Kit’s table!')
    expect(page.shown().line?.words).toBe(words.answers!.kit![0]!.words)
    expect(how(page)).toEqual({ year: 1, went: 'spilt', place: bet + 1, answer: 'kit' })
  })

  it('sits everybody who came somewhere else each year, and nobody who did not', () => {
    // 1. Set up: this year with everywhere open, this year with only the high street and the harbour, and next year
    const [everywhere, seed] = [village.areas.map(({ id }) => id), 7]
    /** The gull gives them away: with every table level but one he is on the head of whoever sits there. The rings are as you left them, so that nobody has to put them there. */
    const seatsIn = ({ day, open }: { day: number, open: AreaId[] }) => {
      const { needs } = game.longTableFor({ seed, day })
      return needs.flatMap((need, dip) => {
        if (need === 0)
          return []
        const bookmark = game.asBookmark(needs.map((rings, table) => table === dip ? 0 : rings))
        openPage(PAGE, { save: { ...save, seed, day, open, hasTicket: true, bigDays: { 'long-table': { year: yearOf(day), went: 'left', isGoing: true, bookmark } } }, here: HERE })
        const [, who] = /a gull on (.+) head/.exec(screen.getByTestId('big-day-picture').getAttribute('aria-label')!)!
        cleanup()
        return [`${dip + 1} ${who}`]
      })
    }

    // 2. Do one thing: see who the gull finds in each
    const [thisYear, halfShut, nextYear] = [{ day: save.day, open: everywhere }, { day: save.day, open: [...save.open] }, { day: save.day + 84, open: everywhere }].map(seatsIn)

    // 3. Check: people, by name, and not in the same places. Fitz and Joyce have no way down from the gardens, and those chairs have somebody down for the day in them
    expect(thisYear!.join()).toMatch(/Fitz’s|Joyce’s/)
    expect(halfShut!.join()).not.toMatch(/Fitz|Joyce/)
    expect(nextYear!.filter(seat => thisYear!.includes(seat)).length).toBeLessThan(nextYear!.length / 2)
  })

  it('has other people at your elbow the next year, unless they could not come', () => {
    // 1. Set up: the second year, with the gardens open and with them shut, and one ring under a table that needs none
    const tooHigh = (open: AreaId[]) => {
      const page = openPage(PAGE, { save: { ...save, day: save.day + 84, open, hasTicket: true }, here: HERE })
      const none = game.longTableFor(page.shown().save).needs.indexOf(0)
      for (let table = 0; table < none; table++)
        press('The table to the right')
      press('Put a ring under')
      const said = screen.getAllByRole('status').map(({ textContent }) => textContent)
      cleanup()
      return said
    }

    // 2. Do one thing: see who says that it is too high
    const [everybody, noGardens] = [tooHigh(village.areas.map(({ id }) => id)), tooHigh(['home', 'street', 'harbour'])]

    // 3. Check: Fitz, who knows about marrows, and Len when Fitz has no way down
    const [first, second] = words.also!.high!.map(({ who, words }) => `${who}: ${words}`)
    expect(everybody).toContain(second)
    expect(noGardens).toContain(first)
  })

  it('has somebody at your elbow, for as long as what they say is so', () => {
    // 1. Set up: the row, and what is under it
    const page = opened()
    const row = game.longTableFor(page.shown().save)
    const isUp = (words: string) => screen.getAllByRole('status').some(({ textContent }) => textContent === words)
    const isSaid = (remark: string) => isUp(`${words.also![remark]![0]!.who}: ${words.also![remark]![0]!.words}`)
    const isTheBet = () => isUp(`Kit says the gravy will stop at table ${row.bet + 1}. There’s a flag on it.`)
    const atFirst = isTheBet()

    // 2. Do one thing: put one under a table that needs none, take it out again, and level it all
    const none = row.needs.indexOf(0)
    for (let table = 0; table < none; table++)
      press('The table to the right')
    press('Put a ring under')
    const tooHigh = isSaid('high') || isSaid('kit')
    press('Take a ring out')
    const backToTheBet = isTheBet()
    for (let table = 0; table < none; table++)
      press('The table to the left')
    levelIt(page)

    // 3. Check: the bet, then that it is too high, then the bet again, and then Mags can see that it is level
    expect([atFirst, tooHigh, backToTheBet, isSaid('level')]).toEqual([true, true, true, true])
  })

  it('counts as having been when you wander off with a ring under something, and does not when you have only looked', () => {
    // 1. Set up: somebody who looks, and somebody who puts a ring under the first table
    const looker = opened()
    press('The table to the right')
    act(() => looker.session.pressB())
    const looked = how(looker)
    cleanup()
    const helper = opened()
    press('Put a ring under')

    // 2. Do one thing: the second wanders off
    act(() => helper.session.pressB())

    // 3. Check: one can still come back, and the other was there, and is sent off with a plate
    expect(looked).toBeUndefined()
    expect(how(helper)).toEqual({ year: 1, went: 'left' })
    expect(helper.shown().line?.words).toBe(words.left[0]!.words)
  })
})
