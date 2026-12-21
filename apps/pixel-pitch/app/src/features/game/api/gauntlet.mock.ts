import type { GameResponse, GauntletBoardRow, GauntletFinish, GauntletLadderId, GauntletRun, GauntletView, LedgerEntry, Reward, TieNews } from '@ld/pixel-pitch-core'
import type { GameApi } from './game-api.types'
import { checkGauntletOneAtATime, compareGauntletRuns, finishGauntletMatch, GAUNTLET_LADDERS, gauntletOpen, gauntletPodium, gauntletTheme, gauntletWeek, kickOffGauntlet, madeUpSide, nextCupWeekStart, normaliseGauntletRun, startGauntletWeek } from '@ld/pixel-pitch-core'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { mockStorage } from '@/lib/platform/mock-storage'
import { useAuthStore } from '@/stores/auth.store'
import { config, load, MOCK_PREFIX, mockGameAction, MockRuleError, now } from './mock-store'

// The Gauntlet for the mock api (development, Playwright, the offline playtest build). The rules are the api's: the
// same kick-off, finish, head start and podium. The runs are kept on the device by week and ladder. There are no
// other players, so each table has a few made-up clubs on it, marked "(test)", climbing through the week. A finish is
// answered again for a repeated key, as the api's Idempotency-Key is, and so is a kick-off. Playwright can lose the next
// finish's or kick-off's answer after it has been saved (`window.__pixelPitchFaults`), as a dropped connection would.

const key = () => `${MOCK_PREFIX}gauntlet:${useAuthStore.getState().userId ?? 'anonymous'}`
const runs = (): Record<string, GauntletRun> => JSON.parse(mockStorage().getItem(key()) ?? '{}') as Record<string, GauntletRun>
const runKey = (week: number, ladder: GauntletLadderId) => `${week}:${ladder}`
function runOf(week: number, ladder: GauntletLadderId): GauntletRun | null {
  const run = runs()[runKey(week, ladder)]
  return run ? normaliseGauntletRun(run) : null
}
const recentRuns = (week: number) => Object.values(runs()).filter(run => run.week >= week - 1).map(normaliseGauntletRun)
const saveRun = (run: GauntletRun) => mockStorage().setItem(key(), JSON.stringify({ ...runs(), [runKey(run.week, run.ladder)]: run }))

/** The made-up clubs on a ladder's table, further up as the week goes on. */
function bots(week: number, ladder: GauntletLadderId, at: number) {
  const rng = createRng(hashSeed('mock-gauntlet-board', week, ladder))
  const weekStart = nextCupWeekStart(at, config) - 7 * 24 * 60 * 60 * 1000
  const through = Math.min(1, Math.max(0, (at - weekStart) / (7 * 24 * 60 * 60 * 1000)))
  return Array.from({ length: 8 }, (_, index) => {
    const side = madeUpSide(week, `gauntlet-${ladder}`, index, 70, config)
    const best = Math.round(rng.int(6, 40) * through)
    return { clubName: `${side.name} (test)`, crest: index * 7 % 32, kitPrimary: ['#3f7fd6', '#d03a2f', '#3fa34d', '#f2a33a'][index % 4], kitSecondary: '#f4f4f4', best, clearedAt: weekStart + index, you: false }
  })
}

function table(week: number, ladder: GauntletLadderId, mine: GauntletRun | null, at: number): GauntletBoardRow[] {
  const club = load()?.club
  const rows = [
    ...bots(week, ladder, at),
    ...(mine && club ? [{ clubName: club.name, crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary, best: mine.rung - 1, clearedAt: mine.clearedAt ?? Number.MAX_SAFE_INTEGER, you: true }] : []),
  ]
  return rows
    .filter(row => row.best > 0)
    .sort((a, b) => compareGauntletRuns({ rung: a.best + 1, clearedAt: a.clearedAt }, { rung: b.best + 1, clearedAt: b.clearedAt }))
    .map(({ clearedAt: _, ...row }, index) => ({ rank: index + 1, ...row }))
}

/** Finish answers by Idempotency-Key, for this page's life: a retry is answered as before. */
const answered = new Map<string, GameResponse & GauntletFinish>()
type KickOff = Awaited<ReturnType<GameApi['kickOffGauntlet']>>
const kickOffs = new Map<string, KickOff>()
const lose = { finish: false, kickOff: false }

// Mock builds only: a compile-time test, so a live build drops these hooks and, with them, the mock itself.
if (import.meta.env.VITE_DATA_MODE !== 'live' && typeof window !== 'undefined') {
  window.__pixelPitchFaults = {
    loseNextGauntletFinish: () => {
      lose.finish = true
    },
    loseNextGauntletKickOff: () => {
      lose.kickOff = true
    },
  }
}

/** Keeps a kick-off's answer for its key, then loses it on the way back when Playwright asked for that. */
function remember(idempotencyKey: string, response: KickOff): KickOff {
  kickOffs.set(idempotencyKey, response)
  if (lose.kickOff) {
    lose.kickOff = false
    throw new TypeError('Failed to fetch')
  }
  return response
}

export const gauntletMock: Pick<GameApi, 'readGauntlet' | 'kickOffGauntlet' | 'finishGauntlet'> = {
  async readGauntlet(): Promise<GauntletView> {
    const at = now()
    const week = gauntletWeek(at, config)
    return {
      week,
      open: gauntletOpen(load()?.club.state.league.tier ?? 0, config),
      theme: gauntletTheme(week, config),
      resetsAt: nextCupWeekStart(at, config),
      ladders: GAUNTLET_LADDERS.map((ladder) => {
        const run = runOf(week, ladder)
        const last = runOf(week - 1, ladder)
        const board = table(week, ladder, run, at)
        return { ladder, run, lastWeekBest: Math.max(0, (last?.rung ?? 1) - 1), lastWeekRun: last, board, crew: null, rank: board.find(row => row.you)?.rank ?? null }
      }),
      now: at,
    }
  },
  kickOffGauntlet: async (ladder, formation, lineup, idempotencyKey) => kickOffs.get(idempotencyKey) ?? remember(idempotencyKey, await mockGameAction((ctx) => {
    const week = gauntletWeek(ctx.now, config)
    checkGauntletOneAtATime(recentRuns(week), ladder, week, ctx.now)
    let run = runOf(week, ladder)
    let state = ctx.state
    const ledger: LedgerEntry[] = []
    const rewards: Reward[] = []
    const ties: TieNews[] = []
    if (!run) {
      // As the api: last week's match left at full time is settled first, then the head start and the podium.
      let last = runOf(week - 1, ladder)
      if (last?.match) {
        const leftover = finishGauntletMatch({ ...ctx, state }, last, null)
        state = leftover.state
        ties.push(...(leftover.ties ?? []))
        rewards.push(...leftover.extra!.rewards)
        last = leftover.extra!.run
        saveRun(last)
      }
      const lastBest = last ? last.rung - 1 : 0
      const started = startGauntletWeek({ ...ctx, state }, ladder, lastBest)
      state = started.state
      ledger.push(...(started.ledger ?? []))
      rewards.push(...started.extra!.rewards)
      run = started.extra!.run
      if (last)
        state = gauntletPodium(state, table(week - 1, ladder, last, ctx.now).find(row => row.you)?.rank ?? null, lastBest, config)
    }
    const kicked = kickOffGauntlet({ ...ctx, state }, run, formation, lineup)
    saveRun(kicked.extra!.run)
    const { settled } = kicked.extra!
    return { state: kicked.state, ledger, ties: [...ties, ...(kicked.ties ?? [])], extra: { ...kicked.extra!, rewards: [...rewards, ...(settled?.rewards ?? [])] } }
  })),
  async finishGauntlet({ ladder, matchId, week, taps }, key) {
    const replay = answered.get(key)
    if (replay)
      return replay
    const response = await mockGameAction((ctx) => {
      const run = runOf(week, ladder)
      if (!run)
        throw new MockRuleError('There is no Gauntlet match being played.')
      const finished = finishGauntletMatch(ctx, run, taps, matchId)
      saveRun(finished.extra!.run)
      return finished
    })
    answered.set(key, response)
    if (lose.finish) {
      lose.finish = false
      throw new TypeError('Failed to fetch')
    }
    return response
  },
}
