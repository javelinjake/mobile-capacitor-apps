import type { EconomyState, Medal, RaceId } from '../src'
import { describe, expect, it } from 'vitest'
import { BODIES, changeLook, DEFAULT_BALANCE, DEFAULT_CAREER, garageOf, lookOf, newEconomy, PAINTS, ROOM_IDS } from '../src'

function withMedals(count: number, medal: Medal, only: (id: RaceId) => boolean = () => true): EconomyState {
  const ids = DEFAULT_CAREER.races.map(race => race.id).filter(only).slice(0, count)
  return { ...newEconomy(DEFAULT_BALANCE, 1), medals: Object.fromEntries(ids.map(id => [id, medal])) }
}

const firsts = (id: RaceId) => id.endsWith('-1')

describe('the player\'s own car', () => {
  it('starts with one paint and one body, and says what is next', () => {
    const garage = garageOf(newEconomy(DEFAULT_BALANCE, 1))
    expect(garage).toEqual({ paints: ['house'], bodies: ['racer'], nextPaint: { id: 'amber', rooms: 1 }, nextBody: { id: 'hatch', golds: 3 } })
  })

  it('gives paint for rooms won and bodies for golds', () => {
    expect(garageOf(withMedals(2, 1, firsts)).paints).toEqual(['house', 'amber', 'sky'])
    expect(garageOf(withMedals(2, 1, firsts)).bodies).toEqual(['racer'])
    expect(garageOf(withMedals(3, 3)).bodies).toEqual(['racer', 'hatch'])
  })

  it('can all be won, and nothing asks for more than there is', () => {
    const garage = garageOf(withMedals(36, 3))
    expect(garage.paints).toHaveLength(PAINTS.length)
    expect(garage.bodies).toHaveLength(BODIES.length)
    expect([garage.nextPaint, garage.nextBody]).toEqual([null, null])
    expect(Math.max(...PAINTS.map(paint => paint.rooms))).toBe(ROOM_IDS.length)
    expect(Math.max(...BODIES.map(body => body.golds))).toBe(DEFAULT_CAREER.races.length)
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
