import type { ClubState, FlowContext, OwnedCard } from '../src'
import { describe, expect, it } from 'vitest'
import { bumpCount, claimQuest, currentQuest, DEFAULT_CONFIG, energyAt, energyExtra, generateCatalogue, grantReward, isGameRuleError, newClubState, parseConfig, questReached, recordProgress, spendEnergy, upgradeState } from '../src'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const squad = (size: number): OwnedCard[] => catalogue.slice(0, size).map((player, index) => ({ id: `c${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))

function context(edit: (state: ClubState) => ClubState = state => state, cards = squad(5)): FlowContext {
  return { state: edit(newClubState(T0, config)), cards, catalogue, players: id => byId.get(id), config, clubId: 'club-q', now: T0 }
}

function refusal(run: () => unknown) {
  try {
    run()
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
  return 'accepted'
}

describe('how far the chain has come', () => {
  it('reaches the step to do now and those before it, not the ones after', () => {
    const fresh = context().state
    expect(questReached(fresh, squad(5), 'open-pack', config)).toBe(true)
    expect(questReached(fresh, squad(5), 'arcade', config)).toBe(false)
  })

  it('counts a step done but never claimed as passed, so ignoring the quest card holds nothing back', () => {
    // A pack opened, six players, a match played: the first three are done though none is claimed.
    const played = context(state => ({ ...state, packsOpened: 1, league: { ...state.league, fixtureNo: 1 } })).state
    expect(questReached(played, squad(6), 'arcade', config)).toBe(true)
    expect(questReached(played, squad(6), 'calendar', config)).toBe(false)
  })

  it('reaches everything for a club that skipped the chain, and a step it does not have', () => {
    const skipped = context(state => ({ ...state, quests: { claimed: [], skipped: true } })).state
    expect(questReached(skipped, squad(5), 'floodlit', config)).toBe(true)
    expect(questReached(context().state, squad(5), 'no-such-step', config)).toBe(true)
  })
})

describe('the quest chain', () => {
  it('starts at its first step, a guided one, not yet done', () => {
    const view = currentQuest(context().state, squad(5), config)!
    expect(view).toMatchObject({ index: 0, total: config.quests.steps.length, progress: 0, done: false, guided: true })
    expect(view.step.id).toBe(config.quests.steps[0].id)
  })

  it('claims each step once it is done, in order, paying its rewards', () => {
    const opened = context(state => ({ ...state, packsOpened: 1 }))
    expect(refusal(() => claimQuest(opened, config.quests.steps[1].id))).toBe('quest-not-next')
    const first = claimQuest(opened, 'open-pack')
    expect(first.state.coins - opened.state.coins).toBe(300)
    expect(first.ledger).toEqual([{ currency: 'coins', amount: 300, reason: 'quest', ref: 'open-pack' }])
    expect(first.state.quests.claimed).toEqual(['open-pack'])
    // Never twice.
    expect(refusal(() => claimQuest({ ...opened, state: first.state }, 'open-pack'))).toBe('quest-not-next')
    // The next step: six in the squad.
    const next = { ...opened, state: first.state }
    expect(refusal(() => claimQuest(next, 'sign'))).toBe('quest-not-done')
    expect(claimQuest({ ...next, cards: squad(6) }, 'sign').state.idle.shelfPacks).toBe(first.state.idle.shelfPacks + 1)
  })

  it('reads lifetime counts, which never reset with the day', () => {
    let state = context().state
    state = recordProgress(recordProgress(state, 'playCabinets'), 'playCabinets')
    expect(state.counts.playCabinets).toBe(2)
    state = { ...state, daily: { ...state.daily, day: state.daily.day + 1, goals: [] } }
    expect(bumpCount(state, 'merges').counts).toMatchObject({ playCabinets: 2, merges: 1 })
    expect(bumpCount(state, 'merges', 0)).toBe(state)
  })

  it('is over after its last step, and absent for a club that skipped it', () => {
    const claimed = config.quests.steps.map(step => step.id)
    expect(currentQuest({ ...context().state, quests: { claimed, skipped: false } }, squad(5), config)).toBeNull()
    expect(currentQuest({ ...context().state, quests: { claimed: [], skipped: true } }, squad(5), config)).toBeNull()
  })

  it('is skipped by an older club already past the first league, and kept by one still in it', () => {
    const { quests: _q, counts: _c, ...old } = newClubState(T0, config)
    expect(upgradeState({ ...old, league: { ...old.league, tier: 3 } }, config).quests).toEqual({ claimed: [], skipped: true })
    expect(upgradeState(old, config).quests).toEqual({ claimed: [], skipped: false })
    // A club that already has the chain is never skipped later, however far it goes.
    const playing = { ...newClubState(T0, config), league: { ...old.league, tier: 6 } }
    expect(upgradeState(playing, config).quests.skipped).toBe(false)
  })

  it('refuses a config with two steps of one id', () => {
    const steps = [...config.quests.steps, config.quests.steps[0]]
    expect(() => parseConfig({ ...config, quests: { ...config.quests, steps } })).toThrow(/same id/)
  })
})

describe('energy as a reward', () => {
  it('sits above the bar, never refills, and is spent first', () => {
    const state = context().state
    const max = energyAt(state, config, T0)
    const given = grantReward(state, { kind: 'energy', amount: 2 }, 'quest').state
    expect(energyExtra(given)).toBe(2)
    expect(energyAt(given, config, T0)).toBe(max + 2)
    const spent = spendEnergy(given, config, T0)
    expect(energyExtra(spent)).toBe(1)
    // The bar was not touched: it is still full.
    expect(spent.energy.fullAt).toBe(given.energy.fullAt)
    const bar = spendEnergy(spent, config, T0 + 1)
    expect(energyExtra(bar)).toBe(0)
    expect(energyAt(bar, config, T0 + 1)).toBe(max)
  })
})
