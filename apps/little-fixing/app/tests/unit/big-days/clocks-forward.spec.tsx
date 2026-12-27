import type { clocksGame, RoomId, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { bigDaySoFar, clocksGame as game, LIST_WAS, listWords, moveWords, setUps, villageClocks } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { places } from '@/world/places'
import { standInCanvas } from '../canvas'
import { gameWith, openPage } from '../page'

/** Clocks Sunday, at twenty past ten in the morning, with a way to everywhere at home. */
const ID = 'clocks-forward'
const MINUTE = 10 * 60 + 20
const everywhere = ['home', 'street', 'allotments', 'station', 'works', 'pier', 'harbour'] as const
const onTheSunday = (more: object = {}) => ({ day: 77, minute: MINUTE, open: [...everywhere], hasTicket: true, ...more })

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** A save with these already on. */
const withOn = (...ids: clocksGame.AnyClockId[]) => ids.reduce<Save>((save, id) => bigDaySoFar(save, ID, game.withOneOn(save, id)), gameWith(onTheSunday()).getShown().save).bigDays

function openedAt(thing: clocksGame.AnyClockId | undefined, more: object = {}) {
  const at = setUps[ID]!.things.find(({ id }) => id === thing)
  const here = at ? { room: at.room, at: { x: at.at[0], y: at.at[1] + 1 }, facing: 'up' } as const : undefined
  return openPage({ kind: 'big-day', day: ID, ...thing && { thing } } as AppPage, { save: onTheSunday(more), ...here && { here } })
}
type Page = ReturnType<typeof openedAt>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const says = (words: string) => screen.queryAllByText((_, element) => element?.tagName === 'P' && element.textContent.includes(words) && element.getAttribute('aria-hidden') !== 'true').length > 0

/** Presses whatever somebody would who had read it, by the words on the buttons. */
function thinkThrough({ shown }: Page, id: clocksGame.AnyClockId) {
  let toy = game.startToy(shown().save, id)
  for (let move = game.nextMove(toy); move; move = game.nextMove(toy)) {
    press(moveWords(toy, move, MINUTE))
    toy = game.pressed(toy, move)
  }
}

describe('the Clocks Go Forward', () => {
  it.each(game.CLOCKS.map(({ id }) => id))('can be put on at the %s, by the words on the buttons, and is remembered when you leave', (id) => {
    // 1. Set up: the page, at that clock
    const page = openedAt(id)

    // 2. Do one thing: do what it says, and go on to the next
    thinkThrough(page, id)
    press('On to the next one')

    // 3. Check: the page has gone, that one is on, and the day is still going
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays[ID]).toMatchObject({ went: 'few', place: 1, answer: id, isGoing: true })
  })

  it('is over at the ninth, and Arthur finds the list', () => {
    // 1. Set up: eight of them on, and standing at the last
    const page = openedAt('harbour', { bigDays: withOn('kitchen', 'post-office', 'cafe', 'flats', 'allotments', 'station', 'works', 'arcade') })

    // 2. Do one thing: put it on, and say so
    thinkThrough(page, 'harbour')
    press('That’s all of them')
    const { line, save } = page.shown()

    // 3. Check: it went the best way it can, and the first thing said is what it feels like
    expect(save.bigDays[ID]).toMatchObject({ went: 'nine', place: 9 })
    expect(save.bigDays[ID]!.isGoing).toBeUndefined()
    expect(line?.words).toBe(listWords.found)
    page.session.pressA()
    expect(LIST_WAS).toContain(page.shown().line?.words)
  })

  it('costs nothing to get wrong: it says something, and there is another go', () => {
    // 1. Set up: Mr Cole’s clock, which goes the other way
    const page = openedAt('arcade')
    const before = page.shown().save

    // 2. Do one thing: turn it on an hour, like any other
    press(villageClocks.arcade.moves.on!)

    // 3. Check: he is kind about it, nothing is written down, and both buttons are still there
    expect(says('two hours out')).toBe(true)
    expect(page.shown().save).toEqual(before)
    expect(screen.getByRole('button', { name: villageClocks.arcade.moves.back! })).toBeTruthy()
  })

  it('can be done with only the arrows and A', () => {
    // 1. Set up: Dev’s four, which is the most there is to press
    const page = openedAt('flats')
    const dialog = screen.getByRole('dialog')
    let toy = game.startToy(page.shown().save, 'flats')
    const picked = () => mainButton(page.container, LOOK_FIRST)!

    // 2. Do one thing: walk to whichever is wanted with the arrows, and press A
    for (let move = game.nextMove(toy); move; move = game.nextMove(toy)) {
      for (let steps = 0; steps < 4 && picked().id !== `lf-way-${move}`; steps++)
        fireEvent.keyDown(dialog, { key: 'ArrowRight' })
      for (let steps = 0; steps < 4 && picked().id !== `lf-way-${move}`; steps++)
        fireEvent.keyDown(dialog, { key: 'ArrowLeft' })
      fireEvent.click(picked())
      toy = game.pressed(toy, move)
    }

    // 3. Check: all four are on, and A is now for going on to the next
    expect(says('All four, and not one of them rang')).toBe(true)
    expect(picked().textContent).toBe('On to the next one')
  })

  it('has Arthur remember something about each one that is left, and takes his word that it will do', () => {
    // 1. Set up: his list, with the first seven on
    const page = openedAt(undefined, { bigDays: withOn('kitchen', 'post-office', 'cafe', 'flats', 'allotments', 'station', 'works') })
    const isLost = says(listWords.lost)

    // 2. Do one thing: ask him twice, and then say that it will do
    press('What can he remember?')
    const first = says(villageClocks.arcade.clue)
    press('And what else?')
    const second = says(villageClocks.harbour.clue)
    press('That’ll do')

    // 3. Check: a hint for each of the two, and the day is over with seven
    expect([isLost, first, second]).toEqual([true, true, true])
    expect(page.shown().save.bigDays[ID]).toMatchObject({ went: 'most', place: 7 })
  })

  it('leaves one that was missed out where it was, and clears the others away', () => {
    // 1. Set up: a week after somebody who only did the kitchen’s
    const { answer } = withOn('kitchen')[ID]!
    const { save } = gameWith(onTheSunday({ day: 84, bigDays: { [ID]: { year: 1, went: 'few', place: 1, answer: answer! } } })).getShown()
    const lookOf = (room: RoomId, clock: string) => places[room].sprites.find(({ name }) => name === `big-${ID}-${clock}`)!.now!({ save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } })

    // 2. Do one thing: look for the cooker, the tide clock’s ladder, and Cyril’s box
    const looks = [lookOf('kitchen', 'kitchen'), lookOf('harbour', 'harbour'), lookOf('clock-tower', 'much-rattling')]

    // 3. Check: only the one that is still an hour out
    expect(looks).toEqual([null, 'before', null])
  })
})
