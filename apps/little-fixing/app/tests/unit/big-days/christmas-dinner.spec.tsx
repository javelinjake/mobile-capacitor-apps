import type { christmasGame, Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { bigDayWords, christmasGame as game, jokes, longestNightGame, scenes, setUps, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { planParty } from '@/world/art/big-days/christmas-dinner/party'
import { places } from '@/world/places'
import { standInCanvas } from '../canvas'
import { gameWith, openPage } from '../page'

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
})

const ID = 'christmas-dinner'
const PAGE = { kind: 'big-day', day: ID, thing: 'table' } as const
const HERE = { room: 'cafe', at: { x: 5, y: 6 }, facing: 'up' } as const
const all = Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
const DINNER: Partial<Save> = { day: 56, minute: 12 * 60 + 5, open: village.areas.map(({ id }) => id), hasTicket: true, fitted: all, seen: scenes.map(({ id }) => id) }
const opened = (changes: Partial<Save> = {}) => openPage(PAGE, { save: { ...DINNER, ...changes }, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const says = () => screen.getByRole('status').textContent
const picture = () => screen.getByTestId('big-day-picture').getAttribute('aria-label')
const a = ({ container }: Page) => fireEvent.click(mainButton(container, LOOK_FIRST)!)
const key = (which: string) => fireEvent.keyDown(document.activeElement === document.body ? screen.getByRole('dialog') : document.activeElement!, { key: which })
const crackersOf = (page: Page) => game.crackersToday(village, page.shown().save)
const answers = () => within(screen.getByRole('group', { name: 'How does it finish?' }))
/** Three pulls, and then somebody unfolds it. */
function pullOne() {
  for (let tug = 0; tug < game.TUGS; tug++)
    press('Pull')
  press('Read the joke')
}
function answerAll(page: Page, ending: christmasGame.Ending, many = game.CRACKERS) {
  crackersOf(page).slice(0, many).forEach(({ joke }, index) => {
    pullOne()
    fireEvent.click(answers().getByRole('button', { name: jokes[joke].ends[ending] }))
    if (index < game.CRACKERS - 1)
      press('The next one')
  })
}
function pudding() {
  press('What’s that light?')
  press('Ooh')
  press('Have some pudding')
}

describe('the page for Christmas dinner', () => {
  it('pulls a cracker with somebody, has a thing of no use in it, and reads you the joke', () => {
    // 1. Set up: the page as it opens
    const page = opened()
    const [first] = crackersOf(page)
    const start = says()

    // 2. Do one thing: pull three times, and ask for the joke
    press('Pull')
    press('Pull')
    const nearly = says()
    press('Pull')
    const bang = says()
    press('Read the joke')

    // 3. Check: who has the other end, that it creaked, that it went, and what it says on the paper
    expect(start).toContain(first!.who)
    expect(nearly).toContain('creaked')
    expect(bang).toMatch(/^Bang!/)
    expect(says()).toBe(`${first!.who} reads it out. “${jokes[first!.joke].asks}”`)
    expect(page.shown().save.bigDays[ID]).toBeUndefined()
  })

  it('has the cups off the hooks when you find the bad answer five times', () => {
    // 1. Set up: the first cracker in your hand
    const page = opened()

    // 2. Do one thing: say the groan to all five, and see the pudding in
    answerAll(page, 'groan')
    const last = says()
    pudding()

    // 3. Check: the last of them got it, it went as well as it can, and there is a roll of silk for it
    const cracker = crackersOf(page).at(-1)!
    expect(last).toBe(`${cracker.who}: ${jokes[cracker.joke].says.groan}`)
    expect(page.shown().save.bigDays[ID]).toMatchObject({ year: 1, went: 'roof', place: 5 })
    expect(page.shown().line?.words).toBe(bigDayWords[ID]!.ends.roof!.says[0]!.words)
  })

  it('goes just as well, in its own way, when you answer every one of them properly', () => {
    // 1. Set up: the first cracker in your hand
    const page = opened()

    // 2. Do one thing: make sense five times
    answerAll(page, 'sense')
    pudding()

    // 3. Check: it is written down as that, with nothing groaned at, and there is still something for you
    expect(page.shown().save.bigDays[ID]).toMatchObject({ went: 'sense', place: 0 })
    expect(page.shown().save.stamps).toBe(2)
  })

  it('gets to the pudding for somebody who only ever presses A', () => {
    // 1. Set up: the page as it opens
    const page = opened()

    // 2. Do one thing: A, up to forty times
    for (let time = 0; time < 40 && page.shown().page; time++)
      a(page)

    // 3. Check: it is over, and it went some way or other that is not leaving
    expect(page.shown().page).toBeNull()
    expect(['roof', 'groans', 'sense']).toContain(page.shown().save.bigDays[ID]!.went)
    expect(page.shown().save.bigDays[ID]!.isGoing).toBeUndefined()
  })

  it('goes through the answers with the arrows, down to Wren, who tells you which it is and never costs you anything', () => {
    // 1. Set up: a joke has been read out
    const page = opened()
    pullOne()
    const [first] = crackersOf(page)
    const picked = () => document.querySelector('[data-picked]')!.textContent

    // 2. Do one thing: down three times, and A
    const start = document.querySelector('[data-picked]')!.id
    key('ArrowDown')
    key('ArrowDown')
    key('ArrowDown')
    const last = picked()
    a(page)
    const hint = says()
    key('ArrowUp')

    // 3. Check: from the first answer to her, she says it is the worst one, and you still have all three to choose from
    expect(start).toBe('lf-way-answer-0')
    expect(last).toBe('Ask Wren')
    expect(hint).toBe('Wren: It’s the WORST one! It’s ALWAYS the worst one!')
    expect(picked()).toContain(jokes[first!.joke].ends[first!.endings[2]!])
    expect(page.shown().save.bigDays[ID]).toBeUndefined()
  })

  it('has Wren give it away by the third time you ask her', () => {
    // 1. Set up: a joke has been read out
    const page = opened()
    pullOne()
    const { joke, endings } = crackersOf(page)[0]!

    // 2. Do one thing: ask her three times, and then answer the one she says
    press('Ask Wren')
    press('Ask Wren')
    press('Ask Wren')
    const place = ['TOP', 'MIDDLE', 'BOTTOM'].findIndex(where => says()!.includes(where))
    press(jokes[joke].ends[endings[place]!])

    // 3. Check: it was the bad one
    expect(endings[place]).toBe('groan')
    expect(says()).toContain(jokes[joke].says.groan)
  })

  it('lets you go when you like, and the rest of them are pulled for you at tea time', () => {
    // 1. Set up: two crackers in
    const page = opened()
    answerAll(page, 'groan', 2)

    // 2. Do one thing: wander off
    press('Wander off')

    // 3. Check: you have been, and somebody says something kind about it
    expect(page.shown().save.bigDays[ID]).toMatchObject({ year: 1, went: 'left' })
    expect(page.shown().save.bigDays[ID]!.isGoing).toBeUndefined()
    expect(page.shown().line?.words).toBe(bigDayWords[ID]!.left[0]!.words)
  })

  it('goes on with the next cracker if the game was shut half way through', () => {
    // 1. Set up: three have been pulled, and then the battery went
    const page = opened({ bigDays: { [ID]: { year: 1, went: 'left', isGoing: true, bookmark: 'groan sense groan' } } })

    // 2. Do one thing: look at where you are
    const [saying, view] = [says(), picture()]

    // 3. Check: the fourth, with whoever has that one, and the first three things by your plate
    const crackers = crackersOf(page)
    expect(saying).toBe(`${crackers[3]!.who} has got hold of the other end of the fourth one.`)
    expect(screen.getByText('Cracker 4 of 5.')).toBeTruthy()
    expect(screen.getByText('Two groans so far.')).toBeTruthy()
    expect(view).toContain('By your plate: ')
  })

  it('never says out loud the answers to a joke that nobody has read yet', () => {
    // 1. Set up: the page as it opens, where the room for the answers is already there
    opened()
    const group = screen.getByRole('group', { name: 'How does it finish?' })
    const before = [group.hasAttribute('inert'), group.classList.contains('invisible')]

    // 2. Do one thing: pull it, and have it read out
    pullOne()

    // 3. Check: hidden from everybody to begin with, and there for everybody afterwards
    expect(before).toEqual([true, true])
    expect([group.hasAttribute('inert'), group.classList.contains('invisible')]).toEqual([false, false])
  })

  it('has the lights go out before there is any pudding, and then it is brought in', () => {
    // 1. Set up: five jokes answered
    const page = opened()
    answerAll(page, 'groan')

    // 2. Do one thing: ask what the light is, and then say “ooh”
    press('What’s that light?')
    const dark = picture()
    press('Ooh')

    // 3. Check: at first there is only the light of it at the end of the counter, and then it is on the table
    expect(dark).toContain('small blue light is coming')
    expect(dark).not.toContain('pudding')
    expect(picture()).toContain('round pudding on the table')
  })

  it('keeps still with Steady lights, pudding and all', () => {
    // 1. Set up: somebody who has asked for that, with one joke answered
    updatePrefs({ isSteady: true })
    const frames = vi.spyOn(window, 'requestAnimationFrame')
    const page = opened()

    // 2. Do one thing: go all the way through it
    answerAll(page, 'groan')
    press('What’s that light?')
    press('Ooh')

    // 3. Check: nothing on the page ever asked for another frame
    expect(frames).not.toHaveBeenCalled()
    expect(picture()).toContain('small blue flames')
  })
})

describe('the picture of Christmas dinner', () => {
  it.each([[142, 160], [160, 150], [166, 187], [187, 240], [211, 195], [320, 300]])('has everybody in it at %i by %i, with whoever pulls a cracker in the front', (width, height) => {
    // 1. Set up: twenty people, five of them with a cracker
    const everybody = [...longestNightGame.NEIGHBOURS]
    const pullers = everybody.slice(3, 8)

    // 2. Do one thing: work out who sits where
    const { seats, back, front } = planParty(width, height, pullers, everybody)

    // 3. Check: twenty seats inside the picture, nobody on anybody’s knee, and the five nearest to you
    const row = (feet: number) => seats.filter(seat => seat.feet === feet).map(({ x }) => x)
    const near = Math.max(...seats.map(({ feet }) => feet))
    expect(seats.map(({ who }) => who).sort()).toEqual(everybody.sort())
    expect(seats.every(({ x }) => x >= 6 && x <= width - 6)).toBe(true)
    for (const feet of new Set(seats.map(seat => seat.feet)))
      expect(Math.min(...row(feet).slice(1).map((x, index) => x - row(feet)[index]!))).toBeGreaterThanOrEqual(13)
    expect(seats.filter(({ who }) => pullers.includes(who)).every(({ feet }) => feet === near)).toBe(true)
    expect(front - back).toBeGreaterThanOrEqual(48)
    expect(seats.every(({ feet }) => feet - 26 > 0)).toBe(true)
  })
})

describe('the café on the day', () => {
  it('puts a hat on everybody at the table once you have sat down, and whose hats they are is who made them', () => {
    // 1. Set up: before you have begun, having begun with nothing printed, over with yours, and the next day
    const been = { year: 1, went: 'groans' }
    const made = { year: 1, item: 'dinner-hats' }
    const momentOf = (changes: object): Moment => ({ save: gameWith({ ...DINNER, ...changes }).getShown().save, now: 0, isCalm: true, lamps: 0, you: { x: 5, y: 6 } })
    const moments = [momentOf({}), momentOf({ bigDays: { [ID]: { ...been, isGoing: true } } }), momentOf({ bigDays: { [ID]: { ...been, made } } }), momentOf({ day: 57, bigDays: { [ID]: { ...been, made } } })]
    const hats = places.cafe.sprites.filter(({ name }) => name.startsWith(`big-${ID}-hat-`))

    // 2. Do one thing: look at every hat, each time
    const looks = moments.map(moment => [...new Set(hats.map(hat => hat.now!(moment)))])

    // 3. Check: one for each of them: none, Kit’s, yours, and none
    expect(hats).toHaveLength(setUps[ID]!.comes.length)
    expect(looks).toEqual([[null], ['chips'], ['printed'], [null]])
  })

  it('keeps a hat off a chair that nobody is in', () => {
    // 1. Set up: only the high street is open, so half of them are people you have never met
    const save = gameWith({ ...DINNER, open: ['home', 'street'], hasTicket: false, fitted: {}, bigDays: { [ID]: { year: 1, went: 'sense' } } }).getShown().save
    const here = game.atTheTable(village, save)

    // 2. Do one thing: see who has one on
    const wearing = places.cafe.sprites.flatMap(({ name, now }) => name.startsWith(`big-${ID}-hat-`) && now!({ save, now: 0, isCalm: true, lamps: 0, you: { x: 5, y: 6 } }) ? [name.slice(`big-${ID}-hat-`.length)] : [])

    // 3. Check: just the ones who came
    expect(wearing.sort()).toEqual([...here].sort())
    expect(wearing.length).toBeLessThan(20)
  })
})

describe('leaning on the table', () => {
  it('pulls the cracker as well, for somebody who would rather tap the picture', () => {
    // 1. Set up: the page as it opens
    opened()
    const canvas = screen.getByTestId('big-day-picture').querySelector('canvas')!

    // 2. Do one thing: tap the picture three times
    for (let tug = 0; tug < game.TUGS; tug++)
      act(() => void fireEvent.pointerDown(canvas, { pointerId: 1, buttons: 1 }))

    // 3. Check: it went off
    expect(says()).toMatch(/^Bang!/)
  })
})
