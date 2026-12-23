import type { ClubState, GameResponse } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG, foundClub, generateCatalogue } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { currentHint, hintTargets } from '@/features/game/lib/hints'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'hints-1', now: T0, config, catalogue, players: id => catalogue.find(player => player.id === id) })
const guided = config.quests.steps.slice(0, config.quests.guidedSteps).map(step => step.id)

/** The club as the app holds it, with `patch` applied to its state. */
function game(patch: (state: ClubState) => ClubState = state => state): GameResponse {
  return { now: T0, club: { id: 1, name: 'Hint FC', crest: 0, kitPrimary: '#fff', kitSecondary: '#000', state: patch(founded.state) }, cards: founded.cards, events: [], fixtures: [] } as never
}

const hint = (value: GameResponse, tapped: readonly string[] = []) => currentHint({ game: value, config, now: T0, tapped: new Set(tapped) })
const pastGuided = (state: ClubState): ClubState => ({ ...state, quests: { claimed: guided, skipped: false } })

describe('the next tap', () => {
  it('starts a new club on the first quest step, the pack on its shelf', () => {
    const first = hint(game())!
    expect(first.id).toBe('quest-open-pack')
    expect(first.path).toBe('/packs')
    expect(first.label).toBe(config.quests.steps[0]!.label)
    expect(first.steps).toBe(true)
    // From another tab the finger is on the tab that leads there.
    expect(hintTargets(first, '/club', new URLSearchParams())).toEqual(['nav:/packs'])
    expect(hintTargets(first, '/packs', new URLSearchParams())[0]).toBe('reveal-next')
  })

  it('finishes an opened pack before anything else in the first session', () => {
    const waiting = game(state => ({ ...state, packsOpened: 1, pendingPack: { no: 1 } as never }))
    expect(hint(waiting)!.id).toBe('pending-pack')
    // Not once the first steps are done: the player may leave a pack for later.
    expect(hint(game(state => pastGuided({ ...state, pendingPack: { no: 1 } as never })))?.id).not.toBe('pending-pack')
  })

  it('points at the Claim button once a step is done, on any step', () => {
    const done = hint(game(state => ({ ...state, packsOpened: 1 })))!
    expect(done).toMatchObject({ id: 'claim-open-pack', path: '/club', targets: ['quest-claim'] })
    expect(hintTargets(done, '/packs', new URLSearchParams())).toEqual(['nav:/club'])
  })

  it('follows the guided steps in the quest order', () => {
    const ids = guided.map((_, at) => hint(game(state => ({ ...state, quests: { claimed: guided.slice(0, at), skipped: false } })))?.id)
    // A step already done shows its claim instead (the squad step is done by the starting squad).
    expect(ids.map(id => id?.replace(/^(quest|claim)-/, ''))).toEqual(guided)
  })

  it('meets the rest of the game after the first steps, one part at a time, and drops a part once it is tapped', () => {
    const after = game(pastGuided)
    const first = hint(after)
    expect(first).not.toBeNull()
    expect(first!.steps).toBeUndefined()
    const next = hint(after, [first!.id])
    expect(next?.id).not.toBe(first!.id)
  })

  it('shows the feature hints straight away when the first steps were skipped', () => {
    const skipped = hint(game(state => ({ ...state, quests: { claimed: [], skipped: true } })))
    expect(skipped?.id.startsWith('quest-')).toBe(false)
  })

  it('puts away only the hint that was skipped, on a guided step too, and comes back for the next step', () => {
    const first = hint(game())!
    expect(hint(game(), [first.id])).toBeNull()
    // The step is done: its claim is a hint of its own.
    expect(hint(game(state => ({ ...state, packsOpened: 1 })), [first.id])?.id).toBe('claim-open-pack')
    const physio = game(state => pastGuided({ ...state, coins: 1_000_000 }))
    const before = ['merge', 'big-chance', 'cup-tie']
    expect(hint(physio, before)?.id).toBe('build-physio')
    expect(hint(physio, [...before, 'build-physio'])?.id).toBe('transfers')
  })

  it('never points at crews or the All-Comers Cup before they open', () => {
    const tapped: string[] = []
    const seen: string[] = []
    const after = game(pastGuided)
    for (let at = 0; at < 20; at++) {
      const next = hint(after, tapped)
      if (!next)
        break
      seen.push(next.id)
      tapped.push(next.id)
      if (!next.tapDone)
        break
    }
    expect(seen).not.toContain('crews')
    expect(seen).not.toContain('all-comers')
  })

  it('points at crews once they open, after what comes before them', () => {
    const before = ['transfers']
    const open = game(state => pastGuided({ ...state, coins: 0, league: { ...state.league, tier: config.crews.unlockTier } }))
    expect(hint(open, before)?.id).toBe('crews')
    expect(hint(open, [...before, 'crews'])?.id).not.toBe('crews')
  })
})

describe('a quest step or goal the player set off to do', () => {
  const steps = config.quests.steps.map(step => step.id)
  const onTrain = (state: ClubState): ClubState => ({ ...state, quests: { claimed: steps.slice(0, steps.indexOf('train')), skipped: false } })
  const followTrain = { from: 'quest' as const, id: 'train', kind: 'trainPlayers', label: 'Train a player' }
  const followed = (value: GameResponse, follow: Parameters<typeof currentHint>[0]['followed']) => currentHint({ game: value, config, now: T0, tapped: new Set(), followed: follow })

  it('points the way to train a player after Go, past the guided steps, until the step is done', () => {
    const training = followed(game(onTrain), followTrain)!
    expect(training).toMatchObject({ id: 'follow-quest-train', path: '/squad' })
    expect(hintTargets(training, '/squad', new URLSearchParams())).toEqual(['train-confirm', 'train-player', 'squad-players'])
    expect(hintTargets(training, '/club', new URLSearchParams())).toEqual(['nav:/squad'])
    // Without Go, no finger on a later step.
    expect(followed(game(onTrain), null)?.id).not.toBe('follow-quest-train')
    // Done: on to claiming it.
    const trained = game(state => ({ ...onTrain(state), counts: { ...state.counts, trainPlayers: 1 } }))
    expect(followed(trained, followTrain)?.id).not.toBe('follow-quest-train')
  })

  it('follows today\'s goal until it is met, and not into the next day', () => {
    const today = (progress: number, day = 5) => game(state => ({ ...pastGuided(state), daily: { ...state.daily, day, goals: [{ id: 'train', kind: 'trainPlayers', target: 1, progress, claimed: false }] } }))
    const follow = { from: 'goal' as const, id: 'train', kind: 'trainPlayers', label: 'Train 1 player', day: 5 }
    expect(followed(today(0), follow)?.id).toBe('follow-goal-train')
    expect(followed(today(1), follow)?.id).not.toBe('follow-goal-train')
    expect(followed(today(0, 6), follow)?.id).not.toBe('follow-goal-train')
  })
})

describe('where the finger goes', () => {
  const stadium = { id: 'quest-first-stand', path: '/stadium', tab: 'stadium', targets: ['build-stand'], label: 'Build up a stand' }

  it('goes in by the Stadium card on Club, which has no tab of its own', () => {
    expect(hintTargets(stadium, '/club', new URLSearchParams())).toEqual(['stadium-link'])
    expect(hintTargets(stadium, '/packs', new URLSearchParams())).toEqual(['nav:/club'])
  })

  it('presses the sub-tab first when the target is under another', () => {
    const grounds = { ...stadium, tab: 'grounds', targets: ['build-physio'] }
    expect(hintTargets(grounds, '/stadium', new URLSearchParams())).toEqual(['tab:grounds', 'build-physio'])
    expect(hintTargets(grounds, '/stadium', new URLSearchParams('tab=grounds'))).toEqual(['build-physio'])
    // The Stadium tab is the first one, so no tab press is needed for it.
    expect(hintTargets(stadium, '/stadium', new URLSearchParams())).toEqual(['build-stand'])
  })

  it('carries the step on into a screen opened from it', () => {
    const arcade = { id: 'quest-arcade', path: '/arcade', targets: ['cabinet-play'], label: 'Play an arcade game' }
    expect(hintTargets(arcade, '/arcade/kick', new URLSearchParams())).toEqual(['cabinet-play'])
  })
})
