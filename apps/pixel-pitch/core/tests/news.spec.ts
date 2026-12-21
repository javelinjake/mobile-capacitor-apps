import type { ClubState, OwnedCard, Player } from '../src'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, generateCatalogue, markNewsSeen, newClubState, setLineup, syncClub } from '../src'

// Matches the full interval apart from the start, and no cups, so the news is only the league's.
const config = { ...DEFAULT_CONFIG, league: { ...DEFAULT_CONFIG.league, openingGapsMinutes: [] }, cups: { ...DEFAULT_CONFIG.cups, levels: [] } }
const HOUR = 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 8, 12)

const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const players = (id: string) => byId.get(id)
const firstOf = (position: Player['position'], skip = 0) => catalogue.filter(player => player.position === position && player.rarity === 'pro')[skip]
const cards: OwnedCard[] = [firstOf('FWD'), firstOf('FWD', 1), firstOf('DEF'), firstOf('DEF', 1), firstOf('GK')]
  .map((player, index) => ({ id: `card-${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
const ready = (): ClubState => setLineup(newClubState(T0, config), '2-2', cards.map(card => card.id), cards)
const sync = (state: ClubState, now: number) => syncClub({ state, cards, players, clubId: 'club-1', config, now })

describe('club news', () => {
  it('keeps the matches played while away until they are seen, adding a second catch-up to the first', () => {
    const interval = config.league.matchIntervalHours * HOUR
    const first = sync(ready(), T0 + 3 * HOUR + 2 * interval + HOUR)
    const news = first.state.news!
    expect(news.matches).toMatchObject({ fromNo: 0, toNo: 2, played: 3 })
    expect(news.matches!.won + news.matches!.drawn + news.matches!.lost).toBe(3)
    expect(news.matches!.coins).toBe(first.fixtures.reduce((sum, fixture) => sum + fixture.coins, 0))

    // A visit that plays nothing leaves the news alone; the next catch-up adds to it.
    expect(sync(first.state, first.state.lastSyncAt! + 60_000).state.news).toEqual(news)
    const second = sync(first.state, T0 + 3 * HOUR + 4 * interval + HOUR)
    expect(second.state.news!.matches).toMatchObject({ fromNo: 0, toNo: 4, played: 5 })
    expect(second.state.news!.since).toBe(news.since)
    expect(second.state.news!.at).toBeGreaterThan(news.at)
  })

  it('does not count a match the player was there for: it is theirs to watch live', () => {
    const kickoff = T0 + 3 * HOUR
    const live = sync(ready(), kickoff + 60_000)
    expect(live.fixtures).toHaveLength(1)
    expect(live.state.live).not.toBeNull()
    expect(live.state.news).toBeNull()
  })

  it('clears only the news that was seen: news added since stays', () => {
    const interval = config.league.matchIntervalHours * HOUR
    const first = sync(ready(), T0 + 3 * HOUR + interval + HOUR)
    const seenAt = first.state.news!.at
    const later = sync(first.state, T0 + 3 * HOUR + 3 * interval + HOUR)

    expect(markNewsSeen(later.state, seenAt).news).toEqual(later.state.news)
    expect(markNewsSeen(later.state, later.state.news!.at).news).toBeNull()
    expect(markNewsSeen(markNewsSeen(first.state, seenAt), seenAt).news).toBeNull()
  })
})
