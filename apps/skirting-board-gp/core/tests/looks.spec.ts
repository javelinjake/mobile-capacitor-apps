import type { EconomyState, Medal, RaceId } from '../src'
import { describe, expect, it } from 'vitest'
import { BODIES, changeLook, DEFAULT_BALANCE, DEFAULT_CAREER, garageOf, HOUSES, lookOf, newEconomy, PAINTS, ROOM_IDS } from '../src'

function withMedals(count: number, medal: Medal, only: (id: RaceId) => boolean = () => true): EconomyState {
  const ids = DEFAULT_CAREER.races.map(race => race.id).filter(only).slice(0, count)
  return { ...newEconomy(DEFAULT_BALANCE, 1), medals: Object.fromEntries(ids.map(id => [id, medal])) }
}

const firsts = (id: RaceId) => id.endsWith('-1')

describe('the player\'s own car', () => {
  it('starts with one paint and one body, and says what is next', () => {
    const garage = garageOf(newEconomy(DEFAULT_BALANCE, 1))
    expect(garage).toEqual({ paints: ['house'], bodies: ['racer'], nextPaint: { id: 'amber', by: 'rooms', count: 1 }, nextBody: { id: 'hatch', by: 'golds', count: 3 } })
  })

  it('gives paint for rooms won and bodies for golds', () => {
    expect(garageOf(withMedals(2, 1, firsts)).paints).toEqual(['house', 'amber', 'sky'])
    expect(garageOf(withMedals(2, 1, firsts)).bodies).toEqual(['racer'])
    expect(garageOf(withMedals(3, 3)).bodies).toEqual(['racer', 'hatch'])
  })

  it('can all be won, the season\'s at home and the rest on tour, and nothing asks for more than there is', () => {
    const season = withMedals(36, 3)
    const most = (by: string) => Math.max(...[...PAINTS, ...BODIES].filter(look => look.by === by).map(look => look.count))
    expect([most('rooms'), most('golds'), most('houses')]).toEqual([ROOM_IDS.length, DEFAULT_CAREER.races.length, HOUSES.length])
    expect(garageOf(season)).toMatchObject({ nextPaint: { by: 'houses', count: 1 }, nextBody: { by: 'houses', count: 2 } })
    const toured = garageOf({ ...season, tour: { ...season.tour, house: HOUSES.length + 1, golds: HOUSES.map(() => 0) } })
    expect(toured).toMatchObject({ nextPaint: null, nextBody: null })
    expect([toured.paints.length, toured.bodies.length]).toEqual([PAINTS.length, BODIES.length])
  })

  it('changes only to something won, and returns the same state when nothing changes', () => {
    const state = withMedals(1, 1, firsts)
    expect(changeLook(state, { paint: 'amber' }).look).toEqual({ paint: 'amber', body: 'racer' })
    expect(changeLook(state, { paint: 'gold' })).toBe(state)
    expect(changeLook(state, { body: 'engine' })).toBe(state)
    expect(changeLook(state, { paint: 'house' })).toBe(state)
  })

  it('draws the first of each for a look it does not know', () => {
    expect(lookOf({ look: { paint: 'tartan', body: 'hatch' } })).toEqual({ paint: 'house', body: 'hatch' })
  })
})
