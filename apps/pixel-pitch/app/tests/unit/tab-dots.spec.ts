import type { ClubState } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG, foundClub, generateCatalogue } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { questNow } from '@/features/game/lib/quests'
import { readyItems } from '@/features/game/lib/ready-now'
import { tabDots } from '@/features/game/lib/tab-dots'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'dots', now: T0, config, catalogue, players: id => catalogue.find(player => player.id === id) })
const guided = config.quests.steps.slice(0, config.quests.guidedSteps).map(step => step.id)
const noCrew = { superGo: null, clashGo: null, chest: false }

function dots(patch: (state: ClubState) => ClubState, crew: typeof noCrew | object = noCrew, ready = 0) {
  const game = { now: T0, club: { id: 1, name: 'Dot FC', crest: 0, kitPrimary: '#fff', kitSecondary: '#000', state: patch(founded.state) }, cards: founded.cards, events: [], fixtures: [] } as never
  return tabDots({ game, config, now: T0, items: readyItems(game, config, catalogue, T0), cups: { level: null, allComers: null, ready } as never, crew: crew as typeof noCrew, quest: questNow(game, config) })
}
const today = Math.floor(T0 / 86_400_000)
/** Past the first steps, with everything that can be taken today taken: only things that keep are left. */
function quiet(state: ClubState): ClubState {
  return {
    ...state,
    quests: { claimed: guided, skipped: true },
    idle: { ...state.idle, shelfPacks: 0 },
    starPacks: 0,
    daily: { ...state.daily, freePackClaimed: true },
    calendar: { ...state.calendar, streak: 1, lastClaimDay: today },
    challenge: { ...state.challenge, day: today, played: true } as never,
  }
}

describe('the red dots', () => {
  it('has only the tab the guided step leads to', () => {
    expect(dots(state => state)).toEqual({ '/club': false, '/packs': true, '/league': false, '/goals': false })
    // The step is done: only Club, where it is claimed.
    expect(dots(state => ({ ...state, packsOpened: 1 }))).toEqual({ '/club': true, '/packs': false, '/league': false, '/goals': false })
  })

  it('has none for arcade energy, or players that can merge: those keep', () => {
    const left = dots(quiet)
    expect(left['/packs']).toBe(false)
    expect(left['/league']).toBe(false)
    expect(left['/goals']).toBe(false)
    expect(Object.keys(left)).not.toContain('/arcade')
    expect(Object.keys(left)).not.toContain('/squad')
  })

  it('shows a pack to open, a cup tie to play and the crew\'s go of the day', () => {
    expect(dots(state => ({ ...quiet(state), idle: { ...state.idle, shelfPacks: 1 } }))['/packs']).toBe(true)
    expect(dots(quiet, noCrew, 1)['/league']).toBe(true)
    expect(dots(quiet, { ...noCrew, chest: true })['/league']).toBe(true)
    expect(dots(quiet, { ...noCrew, clashGo: { cabinet: 'kick', closesAt: T0 + 1 } })['/league']).toBe(true)
  })
})
