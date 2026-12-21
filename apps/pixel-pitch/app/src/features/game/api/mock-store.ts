import type { ClubIdentity, ClubState, FixtureChange, FixtureResult, FlowContext, FlowResult, GameConfig, GameResponse, LineupSnapshot, LiveMomentTrace, MatchReport, OwnedCard, Player, TieNews } from '@ld/pixel-pitch-core'
import type { MockEntry } from './challenge.mock'
import { alignTable, backfillTable, changeFixture, collapseDuplicates, DEBUT_NO, DEFAULT_CONFIG, expiredLive, fixtureReportId, FOOTBALLERS, isGameRuleError, lineupForMatch, missedMatch, NEW_CARD_PREFIX, passedTrace, scoreLineup, seasonOf, settledReports, syncClub, takeSnapshot, tieReports, upgradeState, withTeams } from '@ld/pixel-pitch-core'
import { MOCK_CLOCK_EVENT } from '@/lib/platform/mock-clock'
import { mockStorage } from '@/lib/platform/mock-storage'
import { useAuthStore } from '@/stores/auth.store'
import { MOCK_PREFIX } from './mock-keys'
import { mockRecentReplays, mockReport, storeMockReports } from './mock-reports'

// The game rules running in the browser instead of on the server: development, Playwright and Lighthouse use it.
// This is the mock's store: each user's club in mockStorage(), the mock's clock, and `respond`, which runs a rule on
// the club as an api action would. The actions are in game.mock.ts, the playtest tools in mock-playtest.ts.

export interface MockClub {
  club: GameResponse['club']
  cards: OwnedCard[]
  fixtures: FixtureResult[]
  nextCardId: number
}

export const config: GameConfig = DEFAULT_CONFIG
export const catalogue: Player[] = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
export const players = (id: string) => byId.get(id)
export { MOCK_PREFIX }
export const CLOCK_KEY = `${MOCK_PREFIX}clock`

/**
 * A request the mock refuses, shaped as the api answers one: a 4xx `status`, and the rule's `code` when a rule from
 * `core` refused it, so the app tells a refusal apart (and reads which one) the same way in both modes.
 */
export class MockRuleError extends Error {
  constructor(message: string, readonly status = 400, readonly code?: string) {
    super(message)
    this.name = 'MockRuleError'
  }
}

export function clockOffset() {
  return Number(mockStorage().getItem(CLOCK_KEY) ?? 0)
}

export function now() {
  return Date.now() + clockOffset()
}

// Mock builds only: a compile-time test, so a live build drops these hooks and, with them, the mock itself.
if (import.meta.env.VITE_DATA_MODE !== 'live' && typeof window !== 'undefined') {
  window.__pixelPitchClock = {
    // Every cached screen was fresh by the old time: `SessionScope` reads them all again (MOCK_CLOCK_EVENT).
    advance: (ms: number) => {
      mockStorage().setItem(CLOCK_KEY, String(clockOffset() + ms))
      window.dispatchEvent(new Event(MOCK_CLOCK_EVENT))
    },
    offset: clockOffset,
    // Tests and playtests: switches the League Pass on (for this season) or off without going through the shop.
    setPass: (on: boolean) => {
      const club = load()
      if (club)
        save({ ...club, club: { ...club.club, state: { ...club.club.state, idle: { ...club.club.state.idle, hasPass: on, passSeason: on ? seasonOf(now(), config) : -1 } } } })
    },
  }
}

/** Changes the saved mock club's state in place. Playtest tools only: the rules are not involved. */
export function patchState(change: (state: ClubState) => ClubState) {
  const club = load()
  if (club)
    save({ ...club, club: { ...club.club, state: change(club.club.state) } })
}

export function challengeKey() {
  return `${MOCK_PREFIX}challenge:${useAuthStore.getState().userId ?? 'anonymous'}`
}

export function challengeEntries(): MockEntry[] {
  return JSON.parse(mockStorage().getItem(challengeKey()) ?? '[]') as MockEntry[]
}

export function storageKey() {
  return `${MOCK_PREFIX}club:${useAuthStore.getState().userId ?? 'anonymous'}`
}

/**
 * The server's rule for a player on this device signing in to the cloud: an account with a club keeps it and the
 * device's club is deleted; an account with none takes the device's club. Copied here so the mock behaves the same.
 */
// Mock builds only, as below.
if (import.meta.env.VITE_DATA_MODE !== 'live') {
  useAuthStore.subscribe((next, previous) => {
    if (!previous.user?.isAnonymous || !next.userId || next.userId === previous.userId)
      return
    const from = `${MOCK_PREFIX}club:${previous.userId}`
    const to = `${MOCK_PREFIX}club:${next.userId}`
    const device = mockStorage().getItem(from)
    mockStorage().removeItem(from)
    if (device && !mockStorage().getItem(to))
      mockStorage().setItem(to, device)
  })
}

export function load(): MockClub | null {
  const raw = mockStorage().getItem(storageKey())
  if (!raw)
    return null
  const saved = JSON.parse(raw) as MockClub
  // A club saved before newer features existed gets their starting values, and a squad from before copies stacked is
  // folded to one card per footballer, as the api does. The next save keeps it that way.
  const upgraded = upgradeState(saved.club.state, config)
  // A club saved before the league table was stored gets it rebuilt from its matches, as the api does.
  const table = upgraded.league.table ?? backfillTable(saved.fixtures, upgraded.league, saved.club.id, config)
  const state = { ...upgraded, league: alignTable({ ...upgraded.league, table }, saved.club.id, config) }
  const squad = collapseDuplicates({ cards: saved.cards, lineup: state.lineup, formation: state.formation, players, config })
  return { ...saved, cards: squad.cards, club: { ...saved.club, state: squad.changed ? { ...state, lineup: squad.lineup } : state } }
}

export function save(club: MockClub) {
  mockStorage().setItem(storageKey(), JSON.stringify(club))
}

/** Gives new cards real ids and swaps them into the lineup, as the api does. */
function assignIds(mock: MockClub, state: ClubState, cards: OwnedCard[]) {
  const ids = new Map<string, string>()
  const next = cards.map((card) => {
    if (!card.id.startsWith(NEW_CARD_PREFIX))
      return card
    const id = String(mock.nextCardId++)
    ids.set(card.id, id)
    return { ...card, id }
  })
  return { cards: next, state: { ...state, lineup: state.lineup.map(id => (id ? ids.get(id) ?? id : null)) } }
}

export async function respond<T = object>(run: (mock: MockClub, at: number, ctx: FlowContext) => { state: ClubState, cards?: OwnedCard[], fixtures?: FixtureResult[], fixtureChanges?: FixtureChange[], identity?: ClubIdentity, reports?: MatchReport[], ties?: TieNews[], liveTraces?: Array<{ fixtureNo: number, trace: LiveMomentTrace }>, extra?: T }): Promise<GameResponse & T> {
  const mock = load()
  if (!mock)
    throw new MockRuleError('Create your club first.', 404)
  const at = now()
  const synced = syncClub({ state: mock.club.state, cards: mock.cards, players, clubId: mock.club.id, config, now: at })
  const ctx: FlowContext = { state: synced.state, cards: mock.cards, catalogue, players, config, clubId: mock.club.id, now: at }
  const result = run({ ...mock, club: { ...mock.club, state: synced.state } }, at, ctx)
  const assigned = assignIds(mock, result.state, result.cards ?? mock.cards)
  const fixtures = [...synced.fixtures, ...(result.fixtures ?? [])]
  // A scored moment rewrites a match already stored, as the api does.
  const changes = new Map((result.fixtureChanges ?? []).map(change => [change.no, change]))
  const changedFixtures: FixtureResult[] = []
  const stored = [...mock.fixtures, ...fixtures].map((fixture) => {
    // League matches, and the first match (its penalty); other friendlies have no moment.
    const change = fixture.no >= 0 || fixture.no === DEBUT_NO ? changes.get(fixture.no) : undefined
    if (!change)
      return fixture
    const next = changeFixture(fixture, change)
    changedFixtures.push(next)
    return next
  })
  // Reports of what was settled, as the api saves them: our side as it played each group of matches.
  const look = { name: mock.club.name, crest: mock.club.crest, kitPrimary: mock.club.kitPrimary, kitSecondary: mock.club.kitSecondary }
  const reports = settledReports({
    look,
    recent: mockRecentReplays(),
    groups: [
      { fixtures: synced.fixtures, state: synced.state, cards: mock.cards },
      { fixtures: result.fixtures ?? [], state: result.state, cards: result.cards ?? mock.cards },
    ],
    players,
    config,
  })
  // Cup ties played or decided, the catch-up's first; a decided tie revises the report saved when it was played.
  const ties = tieReports([...synced.ties, ...(result.ties ?? [])], { look, state: synced.state, cards: mock.cards, players, config, saved: id => mockReport(id)?.report ?? null })
  // A live moment the catch-up let run out, then whatever the action did with one.
  const expired = expiredLive(mock.club.state, synced.state, at)
  const traces = [...(expired ? [{ fixtureNo: expired.fixtureNo, trace: passedTrace(expired, 'expired') }] : []), ...(result.liveTraces ?? [])]
  const missed = new Set(synced.fixtures.filter(fixture => missedMatch(fixture, config, at)).map(fixture => fixtureReportId(fixture.no, DEBUT_NO).id))
  const kept = storeMockReports({ reports: [...(result.reports ?? []), ...reports, ...ties], changed: changedFixtures, config, traces, state: assigned.state, trophiesBefore: mock.club.state.trophies, missed })
  const reportsChanged = kept.changed
  const next: MockClub = {
    club: { ...mock.club, ...result.identity, state: kept.state, version: mock.club.version + 1 },
    cards: assigned.cards,
    fixtures: stored,
    nextCardId: mock.nextCardId,
  }
  save(next)
  // A little latency, so pending states show in development as they would on a phone.
  await new Promise(resolve => setTimeout(resolve, 120))
  return { club: next.club, cards: next.cards, fixtures, ...(changedFixtures.length > 0 ? { changedFixtures } : {}), ...(reportsChanged ? { reportsChanged: true as const } : {}), events: synced.events, now: at, configVersion: config.version, ...(result.extra ?? {} as T) }
}

export const identityOf = (mock: MockClub): ClubIdentity => ({ crest: mock.club.crest, kitPrimary: mock.club.kitPrimary, kitSecondary: mock.club.kitSecondary })

export function wrap<T>(run: () => T): T {
  try {
    return run()
  }
  catch (error) {
    throw new MockRuleError(error instanceof Error ? error.message : String(error), 400, isGameRuleError(error) ? error.code : undefined)
  }
}

/** What the mock crews need of the club on this device: its look, its league and its line-up score, as the api scores it. */
export function mockClubForCrews() {
  const mock = load()
  if (!mock)
    return null
  const lineup = lineupForMatch(mock.club.state, mock.cards, players, config)
  const exact = scoreLineup(lineup.formation, lineup.players, config, lineup.bonus).exact
  const { name, crest, kitPrimary, kitSecondary } = mock.club
  return { name, crest, kitPrimary, kitSecondary, tier: mock.club.state.league.tier, lineupScore: Math.round(exact * 10) / 10 }
}

/** The mock's clock, which Playwright and the playtest tools move. */
export const mockNow = () => now()

/** Runs a game rule on the mock club as an api action would: caught up, applied, saved and answered. For the crew mock. */
export function mockGameAction<T = object>(run: (ctx: FlowContext) => FlowResult<T>): Promise<GameResponse & T> {
  return respond<T>((_mock, _at, ctx) => wrap(() => run(ctx)) as never)
}

/** The mock club's line-up now, as a snapshot, for the crew mock's Super Computer. */
export function mockClubSnapshot(): LineupSnapshot | null {
  const mock = load()
  return mock ? takeSnapshot(mock.club.state, mock.cards, players, config) : null
}

/** Where the crew mock keeps the player's crews: one save per user, beside their club. */
export const mockCrewKey = () => `${MOCK_PREFIX}crew:${useAuthStore.getState().userId ?? 'anonymous'}`
