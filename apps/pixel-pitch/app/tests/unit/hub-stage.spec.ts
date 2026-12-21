import { dayIndex, DEFAULT_CONFIG, foundClub, generateCatalogue } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { firstVisit, HUB_STEP, hubShows } from '@/features/game/lib/hub-stage'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 9, 12)
const DAY = 24 * 60 * 60 * 1000
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'hub-stage', now: T0, config, catalogue, players: id => catalogue.find(player => player.id === id) })
type State = typeof founded.state
const today = dayIndex(T0, config)

function shown(patch: (state: State) => State = state => state, now = T0) {
  const state = patch({ ...founded.state, cups: { ...founded.state.cups, firstDay: today } })
  const shows = hubShows({ now, club: { state }, cards: founded.cards } as never, config)
  return (Object.keys(HUB_STEP) as Array<keyof typeof HUB_STEP>).filter(shows)
}

describe('the club screen, a step at a time', () => {
  it('names only steps the Getting started chain has', () => {
    const ids = new Set(config.quests.steps.map(step => step.id))
    expect(Object.values(HUB_STEP).every(id => ids.has(id))).toBe(true)
  })

  it('shows a new club none of the staged parts until the chain reaches them', () => {
    expect(shown()).toEqual([])
    // Through the arcade step to the daily reward: the arcade and the goals are in, the Pass not yet.
    expect(shown(state => ({ ...state, quests: { claimed: ['open-pack', 'sign', 'first-match', 'arcade'], skipped: false } }))).toEqual(['arcade', 'goals'])
  })

  it('shows everything from the club\'s second day, and to a club that skipped the chain', () => {
    expect(shown(state => state, T0 + DAY)).toEqual(Object.keys(HUB_STEP))
    expect(shown(state => ({ ...state, quests: { claimed: [], skipped: true } }))).toEqual(Object.keys(HUB_STEP))
  })
  it('leads a new club\'s first day with the guided step and the card it is about, and returning clubs with Ready now', () => {
    const lead = (patch: (state: State) => State, now = T0) => firstVisit({ now, club: { state: patch({ ...founded.state, cups: { ...founded.state.cups, firstDay: today } }) }, cards: founded.cards } as never, config)
    const at = (claimed: string[]) => (state: State) => ({ ...state, quests: { claimed, skipped: false } })
    expect(lead(at(['open-pack', 'sign']))).toEqual({ focus: 'match' })
    expect(lead(at(['open-pack', 'sign', 'first-match', 'arcade']))).toEqual({ focus: 'streak' })
    expect(lead(at(['open-pack', 'sign', 'first-match', 'arcade', 'calendar']))).toEqual({ focus: 'stadium' })
    // Past the guided steps, from the second day, or a club that skipped the chain: the usual order.
    expect(lead(at(['open-pack', 'sign', 'first-match', 'arcade', 'calendar', 'first-stand']))).toBeNull()
    expect(lead(at(['open-pack', 'sign']), T0 + DAY)).toBeNull()
    expect(lead(state => ({ ...state, quests: { claimed: [], skipped: true } }))).toBeNull()
  })
})
