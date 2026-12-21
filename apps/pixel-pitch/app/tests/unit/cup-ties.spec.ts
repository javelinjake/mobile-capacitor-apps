import type { ClubState, GameResponse } from '@ld/pixel-pitch-core'
import { allComersWeek, cupDay, DEFAULT_CONFIG, foundClub, generateCatalogue, nextCupDayStart } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { cupTies } from '@/features/game/lib/cup-ties'

const config = DEFAULT_CONFIG
// Thursday 10 December 2026, 17:43 GMT.
const T0 = Date.UTC(2026, 11, 10, 17, 43)
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'cups-1', now: T0, config, catalogue, players: id => catalogue.find(player => player.id === id) })
const week = allComersWeek(T0, config)
const today = cupDay(T0, config)
const levelCup = config.cups.levels[0]!

function game(patch: (state: ClubState) => ClubState = state => state): GameResponse {
  return { now: T0, club: { id: 1, name: 'Cup FC', crest: 0, kitPrimary: '#fff', kitSecondary: '#000', state: patch(founded.state) }, cards: founded.cards, events: [], fixtures: [] } as never
}

const inAllComers = game(state => ({ ...state, allComers: { week, formation: '2-2', lineup: [] } }))
const allComers = (days: number[], wins = 0, losses = 0) => ({ week, run: { week, wins, losses, claimed: false, ties: days.map((day, at) => ({ round: at + 1, day })) } }) as never

describe('cupTies', () => {
  it('has nothing when the club is in no cup', () => {
    expect(cupTies(game(), undefined, T0, config)).toEqual({ level: null, allComers: null, ready: 0 })
  })

  it('counts the All-Comers ties left today', () => {
    const ties = cupTies(inAllComers, allComers([today - 1]), T0, config)
    expect(ties.allComers).toEqual({ ready: true, left: config.cups.allComers.tiesPerDay })
    expect(ties.ready).toBe(config.cups.allComers.tiesPerDay)
  })

  it('counts down to UK midnight once the day\'s ties are played', () => {
    const played = Array.from({ length: config.cups.allComers.tiesPerDay }, () => today)
    const ties = cupTies(inAllComers, allComers(played), T0, config)
    expect(ties.allComers).toEqual({ ready: false, at: nextCupDayStart(T0, config) })
    expect(ties.allComers && !ties.allComers.ready && ties.allComers.at).toBe(Date.UTC(2026, 11, 11))
    expect(ties.ready).toBe(0)
  })

  it('leaves out a run that is over, and last week\'s', () => {
    expect(cupTies(inAllComers, allComers([], config.cups.allComers.wins), T0, config).allComers).toBeNull()
    expect(cupTies(game(), allComers([]), T0, config).allComers).toBeNull()
  })

  it('shows the level cup\'s tie as ready, then as tomorrow once played', () => {
    const run = { cup: levelCup.id, week, startDay: today, tier: 1, status: 'playing', ties: [] }
    const ready = cupTies(game(state => ({ ...state, cups: { ...state.cups, run } }) as never), undefined, T0, config)
    expect(ready.level).toEqual({ ready: true, left: 1 })
    expect(ready.ready).toBe(1)
    const played = { ...run, ties: [{ round: 1, day: today, result: 'win', goalsFor: 2, goalsAgainst: 0 }] }
    const later = cupTies(game(state => ({ ...state, cups: { ...state.cups, run: played } }) as never), undefined, T0, config)
    expect(later.level).toEqual({ ready: false, at: nextCupDayStart(T0, config) })
  })
})
