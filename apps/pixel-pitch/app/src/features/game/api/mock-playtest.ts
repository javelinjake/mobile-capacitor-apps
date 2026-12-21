import { addXp, benchCount, benchLimit, clashFullTime, crewWeek, cupDay, cupForTier, dayIndex, duelSchedule, emptyTable, localInstant, nextRound, superSchedule, tieDay } from '@ld/pixel-pitch-core'
import { mockStorage } from '@/lib/platform/mock-storage'
import { catalogue, CLOCK_KEY, clockOffset, config, load, MOCK_PREFIX, mockClubForCrews, mockCrewKey, now, patchState, save } from './mock-store'

// The playtest tools in Settings (the offline playtest build) and the ones Playwright uses: they change the mock's
// clock or its saved club directly, without the rules.

// Mock builds only: a compile-time test, so a live build drops these hooks and, with them, the mock itself.
if (import.meta.env.VITE_DATA_MODE !== 'live' && typeof window !== 'undefined') {
  const DAY = 24 * 60 * 60_000
  window.__pixelPitchPlaytest = {
    status: () => {
      const club = load()
      return { offsetMs: clockOffset(), hasPass: club?.club.state.idle.hasPass ?? false, hasClub: club !== null }
    },
    nextDay: () => {
      const start = config.daily.dayStartOffsetMinutes * 60_000
      const next = (dayIndex(now(), config) + 1) * DAY + start + 60_000
      mockStorage().setItem(CLOCK_KEY, String(clockOffset() + (next - now())))
    },
    grant: gift => patchState(state => ({
      ...state,
      coins: state.coins + (gift.coins ?? 0),
      tokens: state.tokens + (gift.tokens ?? 0),
      starPacks: state.starPacks + (gift.starPacks ?? 0),
      idle: { ...state.idle, gems: state.idle.gems + (gift.gems ?? 0), shelfPacks: state.idle.shelfPacks + (gift.packs ?? 0) },
    })),
    refillEnergy: () => patchState(state => ({ ...state, energy: { ...state.energy, fullAt: 0 } })),
    finishGoals: () => patchState(state => ({ ...state, daily: { ...state.daily, goals: state.daily.goals.map(goal => ({ ...goal, progress: goal.target })) } })),
    addPassXp: xp => patchState(state => addXp(state, xp, config)),
    fillBench: () => {
      const club = load()
      if (!club)
        return
      const owned = new Set(club.cards.map(card => card.playerId))
      const room = benchLimit(club.club.state, config) - benchCount(club.cards, club.club.state.lineup)
      const signed = catalogue.filter(player => !owned.has(player.id)).slice(0, Math.max(0, room))
      const cards = signed.map((player, index) => ({ id: String(club.nextCardId + index), playerId: player.id, stars: index % 5 === 0 ? 2 : 1, trained: 0, copies: index % 4 }))
      save({ ...club, cards: [...club.cards, ...cards], nextCardId: club.nextCardId + cards.length })
    },
    starUp: () => {
      const club = load()
      if (!club)
        return
      const starters = new Set(club.club.state.lineup)
      save({ ...club, cards: club.cards.map(card => (starters.has(card.id) ? { ...card, stars: Math.min(config.cards.maxStars, card.stars + 1) } : card)) })
    },
    climb: by => patchState(state => ({ ...state, league: { ...state.league, tier: Math.max(1, state.league.tier + by), points: 0, table: emptyTable(config.league.teams - 1), tierStartNo: state.league.fixtureNo } })),
    cupNow: () => patchState((state) => {
      const cup = cupForTier(state.league.tier, config)
      if (!cup)
        return state
      const at = now()
      const run = { cup: cup.id, week: cup.weekly ? crewWeek(at, config) : -1, startDay: cupDay(at, config), tier: state.league.tier, status: 'playing' as const, ties: [], shootout: null }
      return { ...state, cups: { ...state.cups, run, once: cup.weekly ? state.cups.once : [...new Set([...state.cups.once, cup.id])] } }
    }),
    cupDraw: () => patchState((state) => {
      const run = state.cups.run
      if (!run || run.status !== 'playing' || run.shootout || tieDay(run, nextRound(run)) > cupDay(now(), config))
        return state
      return { ...state, cups: { ...state.cups, run: { ...run, shootout: { goalsFor: 1, goalsAgainst: 1, started: false } } } }
    }),
    finishBuild: () => patchState(state => (state.grounds.build ? { ...state, grounds: { ...state.grounds, build: { ...state.grounds.build, readyAt: now() } } } : state)),
    endOpeningRun: () => patchState(state => ({ ...state, league: { ...state.league, rampFrom: state.league.rampFrom ?? state.league.fixtureNo } })),
    resetQuests: () => patchState(state => ({ ...state, quests: { claimed: [], skipped: false } })),
    endCupDay: () => {
      const next = localInstant(cupDay(now(), config) + 1, 0, 1, config.crews.clock)
      mockStorage().setItem(CLOCK_KEY, String(clockOffset() + (next - now())))
    },
    // Everything the mock game saved (clubs, challenge, crews, wall, cup, clock), not the sign-in: one prefix.
    reset: () => {
      const storage = mockStorage()
      const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(key => key?.startsWith(MOCK_PREFIX))
      for (const key of keys)
        storage.removeItem(key!)
    },
  }
}

// The crews' playtest tools. Here rather than in the crew mock, so Settings has them however the app was opened.
// Mock builds only: a compile-time test, so a live build drops these hooks and, with them, the mock itself.
if (import.meta.env.VITE_DATA_MODE !== 'live' && typeof window !== 'undefined' && window.__pixelPitchPlaytest) {
  Object.assign(window.__pixelPitchPlaytest, {
    skipToSuper: () => {
      const at = now()
      const week = crewWeek(at, config)
      // To just after the result is in, a few minutes after kick-off.
      const result = superSchedule(week, config).settlesAt
      const target = (at < result ? result : superSchedule(week + 1, config).settlesAt) + 60_000
      window.__pixelPitchClock?.advance(target - at)
    },
    skipToClash: (moment: 'reveal' | 'kickoff' | 'full-time') => {
      const at = now()
      const week = crewWeek(at, config)
      // The next one after now: this week's or, past Saturday's, next week's.
      const moments = [week, week + 1].flatMap(entry => moment === 'full-time'
        ? [clashFullTime(entry, config)]
        : duelSchedule(entry, config).map(day => (moment === 'reveal' ? day.revealAt : day.kickoffAt)))
      const target = moments.find(entry => entry > at)
      if (target)
        window.__pixelPitchClock?.advance(target + 60_000 - at)
    },
    resizeCrew: (by: number) => {
      const raw = mockStorage().getItem(mockCrewKey())
      if (!raw)
        return
      const saved = JSON.parse(raw) as { mine: { crewId: string } | null, crews: Array<{ id: string, others: Array<Record<string, unknown> & { id: string, lineupScore: number }> }> }
      const crew = saved.crews.find(entry => entry.id === saved.mine?.crewId)
      if (!crew)
        return
      if (by < 0) {
        crew.others = crew.others.slice(0, Math.max(0, crew.others.length + by))
      }
      else {
        // New computer crew-mates, rated like the ones already there.
        const template = crew.others[0] ?? { id: 'cpu', clubName: 'Harbour Town', crest: 0, kitPrimary: '#3f7fd6', kitSecondary: '#f4f4f4', tier: config.crews.unlockTier, lineupScore: mockClubForCrews()?.lineupScore ?? 60, role: 'member', since: now() }
        const average = crew.others.length > 0 ? crew.others.reduce((sum, member) => sum + member.lineupScore, 0) / crew.others.length : template.lineupScore
        const room = Math.max(0, config.crews.maxMembers - 1 - crew.others.length)
        for (let added = 0; added < Math.min(by, room); added++) {
          const number = crew.others.length + added + 1
          crew.others.push({ ...template, id: `cpu-added-${Date.now()}-${added}`, clubName: `New Signing ${number}`, role: 'member', since: now() - 7 * 86_400_000, lineupScore: Math.round((average + (added % 3) - 1) * 10) / 10 })
        }
      }
      mockStorage().setItem(mockCrewKey(), JSON.stringify(saved))
    },
    shiftCrewMates: (by: number) => {
      const raw = mockStorage().getItem(mockCrewKey())
      if (!raw)
        return
      const saved = JSON.parse(raw) as { crews: Array<{ others: Array<{ lineupScore: number }> }> }
      for (const crew of saved.crews) {
        for (const member of crew.others)
          member.lineupScore = Math.max(1, Math.round((member.lineupScore + by) * 10) / 10)
      }
      mockStorage().setItem(mockCrewKey(), JSON.stringify(saved))
    },
  })
}
