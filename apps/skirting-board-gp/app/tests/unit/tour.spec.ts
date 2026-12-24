import type { EconomyState } from '@ld/skirting-board-gp-core'
import { DEFAULT_BALANCE as BALANCE, decodeSave, DEFAULT_TOUR, finishRace, houseWon, JOB_KINDS, MAX_PART_LEVEL, moveOn, newSave, PART_IDS, placeFor, placeOf, racesHere, roomsHere, RULE_IDS, teamLevel, togglePart } from '@ld/skirting-board-gp-core'
import { describe, expect, it } from 'vitest'
import { betterGadget, gadgetSavings } from '@/lib/career/gadgets'
import { HOUSE_COUNT, HOUSE_WORDS, houseWords } from '@/lib/career/houses'
import { spoilsOf } from '@/lib/career/spoils'
import { jobWords, PART_LABEL, partWords, raceLabel, ruleWords } from '@/lib/career/tour-words'
import { atLastRace, atRoom } from '@/lib/game/playtest'
import { keepPlaces } from '@/lib/places'
import { inkOf } from '@/lib/race'
import { INKS } from '@/lib/race/palette'
import { rivalNames } from '@/lib/roster'

const HOUSES = Array.from({ length: HOUSE_COUNT }, (_, index) => index + 1)

/** A new game taken straight to a house on tour, everything before it won in silver. */
function inHouse(house: number): EconomyState {
  let { economy } = newSave(BALANCE, 1)
  while (economy.tour.house < house) {
    const moved = moveOn(atLastRace(economy), economy.tour.house)
    if (!moved.ok)
      throw new Error(`Stuck in house ${economy.tour.house}`)
    economy = moved.state
  }
  return economy
}

describe('the words of the tour', () => {
  it('has a name, a driver and a line for each house, no two alike', () => {
    expect(HOUSE_WORDS).toHaveLength(HOUSE_COUNT)
    for (const key of ['name', 'driver', 'line'] as const)
      expect(new Set(HOUSE_WORDS.map(words => words[key])).size, key).toBe(HOUSE_COUNT)
    expect(houseWords(HOUSE_COUNT).driver).toBe('Dot')
    // After the last house the tour goes round again.
    expect(houseWords(HOUSE_COUNT + 1)).toBe(houseWords(1))
  })

  it('never has two drivers of the same name in a race', () => {
    expect(rivalNames(0)).toEqual(['Dot', 'Marlow', 'Pip'])
    for (const house of HOUSES)
      expect(new Set(rivalNames(house)).size, `house ${house}`).toBe(3)
  })

  it('gives every race in a house its own name', () => {
    for (const house of HOUSES) {
      const names = racesHere(placeFor(house)).map(raceLabel)
      expect(new Set(names).size, `house ${house}`).toBe(30)
    }
  })

  it('writes every rule, job and gadget with the number the rules use', () => {
    expect(ruleWords('taps')).toBe('Taps pay ×3, laps pay 40% less')
    expect(ruleWords('batteries')).toBe('They come ×2 as often, each pays ×2, laps pay 10% less')
    const said = [
      ...RULE_IDS.map(ruleWords),
      ...JOB_KINDS.flatMap(kind => DEFAULT_TOUR.jobs.targets[kind].map(target => jobWords(kind, target))),
      ...PART_IDS.flatMap(id => Array.from({ length: MAX_PART_LEVEL }, (_, index) => partWords(id, index + 1))),
    ]
    for (const words of said)
      expect(words, words).toMatch(/^(?!.*(?:undefined|NaN|(?<![.\d])0%)).*\w$/)
    expect(new Set(Object.values(PART_LABEL)).size).toBe(PART_IDS.length)
  })
})

describe('the ink a house is drawn in', () => {
  it('is home\'s own at home, and never the same two houses running', () => {
    expect(inkOf(0)).toBe(0)
    for (const house of HOUSES) {
      expect(INKS[inkOf(house)], `house ${house}`).toBeDefined()
      expect(inkOf(house), `house ${house}`).not.toBe(inkOf(house - 1))
    }
  })
})

describe('skipping about on tour, for playtests', () => {
  it('leaves a save the game accepts, in any room of any house', () => {
    for (const house of [1, 13, HOUSE_COUNT, HOUSE_COUNT + 1]) {
      const arrived = inHouse(house)
      const place = placeOf(arrived)
      for (const room of roomsHere(place.balance)) {
        const economy = atRoom(arrived, room)
        expect(decodeSave({ ...newSave(BALANCE, 1), economy }, BALANCE).ok, `house ${house}, ${room}`).toBe(true)
        expect(teamLevel(economy), `house ${house}, ${room}`).toBe(racesHere(place).find(race => race.room === room)!.level)
      }
      expect(houseWon(atLastRace(arrived)), `house ${house}`).toBe(true)
    }
  })
})

describe('gadgets before a race', () => {
  const economy = atRoom(inHouse(20), 'lounge')
  const { career } = placeOf(economy)
  const race = racesHere(placeOf(economy)).find(each => each.room === 'lounge')!
  const plan = { setup: 'speed', option: career.options.lounge[0]?.id ?? null } as const
  const order = (state: EconomyState) => gadgetSavings(state, career, race, plan).map(part => part.id)

  it('are in the same order whatever is on the car, so nothing moves when one is put on', () => {
    const [first, second] = order(economy)
    expect(order(togglePart(togglePart(economy, second!), first!))).toEqual(order(economy))
  })

  it('names one left at home only when it would have been quicker', () => {
    const bare = { ...economy, tour: { ...economy.tour, fitted: [] } }
    const best = gadgetSavings(bare, career, race, plan)[0]!
    expect(betterGadget(bare, career, race, plan)).toMatchObject({ id: best.id, ms: best.ms })
    // The best three on the car: nothing at home beats them.
    const fitted = gadgetSavings(bare, career, race, plan).slice(0, 3).map(part => part.id)
    expect(betterGadget({ ...bare, tour: { ...bare.tour, fitted } }, career, race, plan)).toBeNull()
  })
})

describe('the rows of the jobs board', () => {
  it('keeps each job where it was when one goes, and puts a new one in the gap', () => {
    const board = keepPlaces([null, null, null], [4, 5, 6])
    expect(board).toEqual([4, 5, 6])
    expect(keepPlaces(board, [4, 6])).toEqual([4, null, 6])
    expect(keepPlaces([4, null, 6], [4, 6, 7])).toEqual([4, 7, 6])
  })
})

describe('what a race wins', () => {
  /** Runs a race with a team far better than it asks for. */
  const win = (economy: EconomyState, id: EconomyState['medals'] extends Partial<Record<infer Id, unknown>> ? Id : never) => {
    const place = placeOf(economy)
    const race = place.career.races.find(each => each.id === id)!
    const settled = finishRace(economy, place.balance, place.career, id, { setup: 'control', option: place.career.options[race.room][0]?.id ?? null }, race.level + 60, 0)
    if (!settled.ok)
      throw new Error(settled.reason)
    return spoilsOf(economy, settled.state, race)
  }

  it('is a perk and the next room at home, with the room\'s first race', () => {
    const { economy } = newSave(BALANCE, 1)
    expect(win(atRoom(economy, 'bedroom'), 'bedroom-1')).toMatchObject({ perk: 'turbo-taps', opened: 'landing', house: null })
    expect(win({ ...atRoom(economy, 'landing') }, 'bedroom-2')).toMatchObject({ perk: null, opened: null })
  })

  it('is the next room on tour with the last race in one, and the house with the last of all', () => {
    const arrived = inHouse(1)
    const place = placeOf(arrived)
    const races = racesHere(place)
    const [first, second] = roomsHere(place.balance)
    const without = (economy: EconomyState, id: string) => ({ ...economy, medals: Object.fromEntries(Object.entries(economy.medals).filter(([each]) => each !== id)) })
    const last = races.filter(race => race.room === first).at(-1)!
    const nearly = without({ ...atRoom(arrived, second!), track: 0 }, last.id)
    expect(win(nearly, races[0]!.id)).toMatchObject({ opened: null, house: null })
    expect(win(nearly, last.id)).toMatchObject({ perk: null, opened: second, house: null })
    const final = races.at(-1)!
    expect(win(without(atLastRace(arrived), final.id), final.id)).toMatchObject({ opened: null, house: 1, looks: { paints: ['mint'] } })
  })
})
