import type { ClubState, OwnedCard, Player, SyncResult } from '../src'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { clubNotificationTimes, DEFAULT_CONFIG, FOOTBALLERS, foundClub, generateCatalogue, isGameRuleError, lineupForMatch, newClubState, playDebut, rollStarterSquad, sellCard, sellCards, setCardLock, setLineup, syncClub, trainInClub, upgradeInClub } from '../src'

// Matches the full interval apart from the start; the quick opening has its own tests.
const config = { ...DEFAULT_CONFIG, league: { ...DEFAULT_CONFIG.league, openingGapsMinutes: [] }, shelf: { ...DEFAULT_CONFIG.shelf, intervalMinutes: 45, capacity: 10, capacityWithPass: 16, extraPacksPerDay: 3 } }
const HOUR = 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 8, 12)

const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const firstOf = (position: Player['position'], skip = 0) => catalogue.filter(player => player.position === position && player.rarity === 'pro')[skip]

const cards: OwnedCard[] = [firstOf('FWD'), firstOf('FWD', 1), firstOf('DEF'), firstOf('DEF', 1), firstOf('GK')]
  .map((player, index) => ({ id: `card-${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
const ready = (): ClubState => setLineup(newClubState(T0, config), '2-2', cards.map(card => card.id), cards)
const sync = (state: ClubState, now: number): SyncResult => syncClub({ state, cards, players, clubId: 'club-1', config, now })

describe('a new club', () => {
  it('starts with an empty lineup, no coins and the first match three hours away', () => {
    const club = newClubState(T0, config)
    expect(club.lineup).toEqual([null, null, null, null, null])
    expect(club.coins).toBe(0)
    expect(club.league.nextKickoffAt).toBe(T0 + 3 * HOUR)
  })
})

describe('setLineup', () => {
  it('fields the player\'s own cards in the chosen formation', () => {
    const club = setLineup(newClubState(T0, config), '1-1-2', ['card-0', 'card-1', null, 'card-2', 'card-4'], cards)
    expect(club.formation).toBe('1-1-2')
    expect(lineupForMatch(club, cards, players, config).players.filter(Boolean)).toHaveLength(4)
  })

  it('refuses someone else\'s card, a player twice, a bad formation or the wrong number of slots', () => {
    const club = newClubState(T0, config)
    const refusal = (run: () => unknown) => {
      try {
        run()
      }
      catch (error) {
        return isGameRuleError(error) ? error.code : 'other'
      }
      return 'accepted'
    }
    expect(refusal(() => setLineup(club, '2-2', ['someone-elses', null, null, null, null], cards))).toBe('not-owned')
    expect(refusal(() => setLineup(club, '2-2', ['card-0', 'card-0', null, null, null], cards))).toBe('duplicate')
    expect(refusal(() => setLineup(club, '4-4-2', [null, null, null, null, null], cards))).toBe('formation')
    expect(refusal(() => setLineup(club, '2-2', [null, null, null], cards))).toBe('lineup-size')
  })

  it('plays a slot empty once its card is gone', () => {
    const lineup = lineupForMatch(ready(), cards.slice(1), players, config)
    expect(lineup.players[0]).toBeNull()
    expect(lineup.players.slice(1).every(Boolean)).toBe(true)
  })
})

describe('syncClub', () => {
  it('fills the shelf, plays the matches that fell due and pays their coins', () => {
    const result = sync(ready(), T0 + 10 * HOUR)
    expect(result.fixtures).toHaveLength(3)
    expect(result.state.idle.shelfPacks).toBe(10)
    expect(result.state.coins).toBe(result.fixtures.reduce((sum, match) => sum + match.coins, 0))
    const summary = result.events.find(event => event.type === 'matches')
    expect(summary).toMatchObject({ type: 'matches', played: 3, coins: result.state.coins, skipped: 0 })
  })

  it('reports nothing about matches when none were due', () => {
    const result = sync(ready(), T0 + HOUR)
    expect(result.fixtures).toEqual([])
    expect(result.events.some(event => event.type === 'matches')).toBe(false)
  })

  it('gives the same club whether it catches up in pieces or all at once', () => {
    const rng = createRng('club-invariance')
    for (let run = 0; run < 25; run++) {
      // Below the catch-up limit (56 matches, about 160 hours with the ramp's quick matches), where nothing is skipped.
      const end = T0 + rng.int(1, 150) * HOUR
      const times = Array.from({ length: rng.int(1, 6) }, () => T0 + rng.int(0, end - T0)).sort((a, b) => a - b)

      // The return gift is left out here: it rewards coming back after days away, so it depends on the visits. So do
      // cups (a cup starts on the first visit of its week): `cup.spec` checks a run catches up the same either way.
      const noGift = { ...config, comeback: { ...config.comeback, rewards: [] }, cups: { ...config.cups, levels: [] } }
      const at = (club: ClubState, now: number) => syncClub({ state: club, cards, players, clubId: 'club-1', config: noGift, now })
      let state = ready()
      const fixtures = []
      for (const time of [...times, end]) {
        const part = at(state, time)
        fixtures.push(...part.fixtures)
        state = part.state
      }
      const once = at(ready(), end)

      // Daily gems are a deliberate exception: they reward each day the player opens the game, so two visits on two
      // days earn twice what one visit does. The streak rule and the day cups count from start on the first visit, which
      // differs too, and so does the news: when it was added, and a match played live on one visit is news on the other.
      const withoutGems = (club: ClubState) => ({ ...club, idle: { ...club.idle, gems: 0, gemsGrantedForDay: 0 }, calendar: { ...club.calendar, strictFrom: 0 }, cups: { ...club.cups, firstDay: 0 }, news: null })
      expect(fixtures).toEqual(once.fixtures)
      expect(withoutGems(state)).toEqual(withoutGems(once.state))
    }
  })

  it('pays the return gift once, after three days away, and not for a shorter absence', () => {
    const DAY = 24 * HOUR
    const first = sync(ready(), T0 + HOUR)
    expect(first.state.lastSyncAt).toBe(T0 + HOUR)
    expect(first.events.some(event => event.type === 'comeback')).toBe(false)

    const short = sync(first.state, T0 + HOUR + 2 * DAY)
    expect(short.events.some(event => event.type === 'comeback')).toBe(false)

    const before = short.state
    const backAt = before.lastSyncAt! + 3 * DAY + HOUR
    const back = sync(before, backAt)
    expect(back.events).toContainEqual({ type: 'comeback', days: 3, rewards: config.comeback.rewards })
    // Everything else the three days brought (matches, perhaps a promotion) is the same as without the gift.
    const without = syncClub({ state: before, cards, players, clubId: 'club-1', config: { ...config, comeback: { ...config.comeback, rewards: [] } }, now: backAt })
    expect(back.state.starPacks).toBe(without.state.starPacks + 1)
    expect(back.state.coins).toBe(without.state.coins + 500)
    expect(back.ledger).toContainEqual({ currency: 'coins', amount: 500, reason: 'comeback', ref: undefined })
    // The next sync, a minute later, pays nothing more.
    const again = sync(back.state, back.state.lastSyncAt! + 60_000)
    expect(again.events.some(event => event.type === 'comeback')).toBe(false)
    expect(again.state.starPacks).toBe(back.state.starPacks)
  })

  it('never pays a return gift to a club from before visits were recorded, and starts recording', () => {
    const old = { ...ready(), lastSyncAt: undefined }
    const synced = sync(old, T0 + 10 * 24 * HOUR)
    expect(synced.events.some(event => event.type === 'comeback')).toBe(false)
    expect(synced.state.lastSyncAt).toBe(T0 + 10 * 24 * HOUR)
  })

  it('reports a promotion in the summary', () => {
    const club = { ...ready(), league: { ...ready().league, points: 49 } }
    const result = sync(club, T0 + 3 * HOUR)
    expect(result.events.find(event => event.type === 'matches')).toMatchObject({ promotedTo: 2 })
  })
})

describe('clubNotificationTimes', () => {
  it('includes the next kick-off', () => {
    const club = ready()
    expect(clubNotificationTimes(club, config, T0).nextKickoffAt).toBe(T0 + 3 * HOUR)
  })
})

describe('starter squad and debut', () => {
  it('gives one player per starter position, exactly one Pro, no duplicates', () => {
    for (let seed = 0; seed < 50; seed++) {
      const squad = rollStarterSquad({ catalogue, seed, config })
      expect(squad.map(player => player.position)).toEqual(config.onboarding.starterPositions)
      expect(squad.filter(player => player.rarity === 'pro')).toHaveLength(1)
      expect(squad.every(player => ['grassroots', 'semipro', 'pro'].includes(player.rarity))).toBe(true)
      expect(new Set(squad.map(player => player.id)).size).toBe(squad.length)
    }
  })

  it('plays the debut level, every goal before the player\'s penalty to win it, the same way for the same club', () => {
    const starters = rollStarterSquad({ catalogue, seed: 'club-9', config })
    const squad: OwnedCard[] = starters.map((player, index) => ({ id: `s${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
    const club = setLineup(newClubState(T0, config), '2-2', squad.map(card => card.id), squad)
    const minute = config.onboarding.debutChanceMinute
    for (const clubId of ['club-9', 'club-10', 'club-11', 42]) {
      const debut = playDebut({ state: club, cards: squad, players, clubId, config, now: T0 })
      expect(debut.fixture).toMatchObject({ no: -1, result: 'draw', points: 0 })
      expect(debut.fixture.goalsFor).toBeGreaterThan(0)
      expect(debut.fixture.events.filter(event => event.kind === 'goal').every(event => event.minute < minute)).toBe(true)
      expect(debut.chance).toMatchObject({ fixtureNo: -1, kind: 'penalty', minute, goalsFor: debut.fixture.goalsFor, goalsAgainst: debut.fixture.goalsAgainst })
      expect(debut.state.coins).toBe(config.league.drawCoins)
      expect(debut.state.league).toEqual(club.league)
    }
    expect(playDebut({ state: club, cards: squad, players, clubId: 'club-9', config, now: T0 })).toEqual(playDebut({ state: club, cards: squad, players, clubId: 'club-9', config, now: T0 }))
    // With the moment turned off, the old scripted win.
    const off = { ...config, onboarding: { ...config.onboarding, debutChanceMinute: 0 } }
    const win = playDebut({ state: club, cards: squad, players, clubId: 'club-9', config: off, now: T0 })
    expect(win.fixture.result).toBe('win')
    expect(win.chance).toBeNull()
  })
})

describe('selling, merging and training in a club', () => {
  const bench: OwnedCard[] = [
    { id: 'bench-0', playerId: firstOf('MID').id, stars: 1, trained: 0, copies: 2 },
    { id: 'bench-1', playerId: firstOf('MID', 1).id, stars: 1, trained: 0, copies: 0 },
  ]
  const squad = [...cards, ...bench]
  const code = (run: () => unknown) => {
    try {
      run()
      return 'accepted'
    }
    catch (error) {
      return isGameRuleError(error) ? error.code : 'other'
    }
  }

  it('sells a bench player for coins, spare copies included, but not one in the lineup', () => {
    const club = setLineup(newClubState(T0, config), '2-2', cards.map(card => card.id), squad)
    const sold = sellCard(club, squad, 'bench-0', players, config)
    expect(sold.coins).toBe(config.cards.sellValue.pro * 3)
    expect(sold.state.coins).toBe(sold.coins)
    expect(sold.cards.map(card => card.id)).not.toContain('bench-0')
    expect(code(() => sellCard(club, squad, 'card-0', players, config))).toBe('in-lineup')
    expect(code(() => sellCard(club, squad, 'nope', players, config))).toBe('not-owned')
  })

  it('sells several bench players at once, all or none', () => {
    const club = setLineup(newClubState(T0, config), '2-2', cards.map(card => card.id), squad)
    const sold = sellCards(club, squad, ['bench-0', 'bench-1'], players, config)
    expect(sold.coins).toBe(config.cards.sellValue.pro * 4)
    expect(sold.sold).toBe(2)
    expect(sold.cards).toHaveLength(cards.length)
    expect(code(() => sellCards(club, squad, ['bench-0', 'card-0'], players, config))).toBe('in-lineup')
    expect(code(() => sellCards(club, squad, ['bench-0', 'bench-0'], players, config))).toBe('duplicate')
    expect(code(() => sellCards(club, squad, [], players, config))).toBe('none')
  })

  it('merges spare copies into the next star on the same card, which keeps its place in the lineup', () => {
    const playing = squad.map(card => (card.id === 'card-0' ? { ...card, copies: 2, trained: 1 } : card))
    const club = setLineup(newClubState(T0, config), '2-2', cards.map(card => card.id), playing)
    const merged = upgradeInClub(club, playing, 'card-0', config)
    expect(merged.after).toEqual({ ...merged.before, stars: 2, copies: 0 })
    expect(merged.state.lineup).toEqual(club.lineup)
    expect(merged.cards).toHaveLength(playing.length)
    expect(code(() => upgradeInClub(club, playing, 'bench-1', config))).toBe('copies')
  })

  it('trains for coins, refusing when the club cannot afford it', () => {
    const broke = newClubState(T0, config)
    expect(code(() => trainInClub(broke, squad, 'card-0', players, config))).toBe('coins')
    const rich = { ...broke, coins: 10_000 }
    const trained = trainInClub(rich, squad, 'card-0', players, config)
    expect(trained.coins).toBe(-config.cards.trainingCost.pro)
    expect(trained.state.coins).toBe(10_000 - config.cards.trainingCost.pro)
    expect(trained.cards.find(card => card.id === 'card-0')!.trained).toBe(1)
  })
})

describe('locked players', () => {
  const club = foundClub({ clubId: 'lock', now: T0, config: DEFAULT_CONFIG, catalogue: FOOTBALLERS, players: id => FOOTBALLERS.find(player => player.id === id) })
  const players = (id: string) => FOOTBALLERS.find(player => player.id === id)
  const bench: OwnedCard = { id: 'b1', playerId: 'p001', stars: 1, trained: 0, copies: 0 }
  const cards = [...club.cards, bench]

  it('are never sold, alone or in bulk, until unlocked', () => {
    const state = setCardLock(club.state, cards, 'b1', true)
    expect(state.locked).toEqual(['b1'])
    expect(() => sellCard(state, cards, 'b1', players, DEFAULT_CONFIG)).toThrow(/locked/)
    expect(() => sellCards(state, cards, ['b1'], players, DEFAULT_CONFIG)).toThrow(/locked/)
    const open = setCardLock(state, cards, 'b1', false)
    expect(sellCard(open, cards, 'b1', players, DEFAULT_CONFIG).cards.some(card => card.id === 'b1')).toBe(false)
  })

  it('can only lock the club\'s own cards, and forget locks on cards gone', () => {
    expect(() => setCardLock(club.state, cards, 'someone-elses', true)).toThrow()
    const state = setCardLock({ ...club.state, locked: ['sold-long-ago'] }, cards, 'b1', true)
    expect(state.locked).toEqual(['b1'])
  })
})

describe('training with tokens', () => {
  it('can be paid in tokens instead of coins, at its own price', () => {
    const players = (id: string) => FOOTBALLERS.find(player => player.id === id)
    const club = foundClub({ clubId: 'tok', now: T0, config: DEFAULT_CONFIG, catalogue: FOOTBALLERS, players })
    const card = club.cards[0]
    const player = players(card.playerId)!
    const price = DEFAULT_CONFIG.cards.trainingTokens[player.rarity]
    const rich = { ...club.state, tokens: price, coins: 0 }
    const trained = trainInClub(rich, club.cards, card.id, players, DEFAULT_CONFIG, 'tokens')
    expect(trained.state.tokens).toBe(0)
    expect(trained.state.coins).toBe(0)
    expect(trained.tokens).toBe(-price)
    expect(trained.cards.find(entry => entry.id === card.id)!.trained).toBe(1)
    expect(() => trainInClub({ ...rich, tokens: price - 1 }, club.cards, card.id, players, DEFAULT_CONFIG, 'tokens')).toThrow(/tokens/)
  })
})

it('saves a complete side by player identity without changing the playing five', () => {
  const club = ready()
  const reversed = [...cards].reverse()
  const saved = setLineup(club, '2-2', reversed.map(card => card.id), cards, 'Mixed')
  expect(saved.lineup).toEqual(club.lineup)
  expect(saved.savedSides?.Mixed?.players).toEqual(reversed.map(card => card.playerId))
  expect(() => setLineup(club, '2-2', club.lineup, cards, 'unknown')).toThrow()
  expect(() => setLineup(club, '2-2', club.lineup.map(() => null), cards, 'Mixed')).toThrow()
})
