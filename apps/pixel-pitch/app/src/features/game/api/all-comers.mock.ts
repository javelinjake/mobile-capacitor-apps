import type { AllComersBoardRow, AllComersRun, AllComersView, CupOpponent, FlowContext } from '@ld/pixel-pitch-core'
import type { GameApi } from './game-api.types'
import { allComersOpen, allComersReward, allComersRule, allComersSnapshot, allComersWeek, checkSeen, claimAllComers, cupStrength, enterAllComers, madeUpSide, newRun, playAllComersTie, publicOpponent, runDone, setAllComersLineup } from '@ld/pixel-pitch-core'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { mockStorage } from '@/lib/platform/mock-storage'
import { useAuthStore } from '@/stores/auth.store'
import { config, load, MOCK_PREFIX, mockGameAction, MockRuleError, now } from './mock-store'

// The All-Comers Cup for the mock api (development, Playwright, the offline playtest build): there are no other
// players, so every tie is against a made-up side near the club's strength (`madeUpSide`), as the api plays a thin
// week, and the board has a few made-up clubs on it, marked "(test)". The runs are kept on the device, by week, with
// the side drawn for each run's next tie, as the api keeps it on the entry.

const key = () => `${MOCK_PREFIX}all-comers:${useAuthStore.getState().userId ?? 'anonymous'}`
const runs = (): Record<string, AllComersRun> => JSON.parse(mockStorage().getItem(key()) ?? '{}') as Record<string, AllComersRun>
const saveRun = (run: AllComersRun) => mockStorage().setItem(key(), JSON.stringify({ ...runs(), [run.week]: run }))

interface Drawn { round: number, opponent: CupOpponent }
const drawsKey = () => `${key()}:next`
const draws = (): Record<string, Drawn | null> => JSON.parse(mockStorage().getItem(drawsKey()) ?? '{}') as Record<string, Drawn | null>
const saveDraw = (week: number, drawn: Drawn | null) => mockStorage().setItem(drawsKey(), JSON.stringify({ ...draws(), [week]: drawn }))
/** The made-up side for a round, near the cup line-up's strength as it is now. */
function draw(ctx: Pick<FlowContext, 'state' | 'cards' | 'players' | 'config' | 'clubId'>, week: number, round: number): Drawn {
  const ours = allComersSnapshot(ctx)
  return { round, opponent: madeUpSide(week, ctx.clubId, round, ours ? cupStrength(ours, config) : 0, config) }
}

function board(week: number, mine: AllComersRun | null): AllComersBoardRow[] {
  const club = load()?.club
  const rng = createRng(hashSeed('mock-all-comers-board', week))
  const bots = Array.from({ length: 8 }, (_, index) => {
    const side = madeUpSide(week, 'board', index, 70, config)
    const wins = rng.int(0, 7)
    return { clubName: `${side.name} (test)`, crest: index * 5 % 32, kitPrimary: ['#3f7fd6', '#d03a2f', '#3fa34d', '#f2a33a'][index % 4], kitSecondary: '#f4f4f4', wins, losses: wins === 7 ? rng.int(0, 2) : rng.int(0, 3), you: false }
  })
  const rows = [...bots, ...(mine && club ? [{ clubName: club.name, crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary, wins: mine.wins, losses: mine.losses, you: true }] : [])]
  return rows.sort((a, b) => b.wins - a.wins || a.losses - b.losses).map((row, index) => ({ rank: index + 1, ...row }))
}

export const allComersMock: Pick<GameApi, 'readAllComers' | 'enterAllComers' | 'setAllComersLineup' | 'playAllComers' | 'claimAllComers'> = {
  async readAllComers(): Promise<AllComersView> {
    const at = now()
    const week = allComersWeek(at, config)
    const run = runs()[week] ?? null
    const last = runs()[week - 1]
    const drawn = run && !runDone(run, config) ? draws()[week] ?? null : null
    return {
      week,
      rule: allComersRule(week, config),
      open: allComersOpen(load()?.club.state.league.tier ?? 0, config),
      fee: config.cups.allComers.fee,
      rewards: config.cups.allComers.rewards,
      run,
      next: drawn ? { round: drawn.round, opponent: publicOpponent(drawn.opponent) } : null,
      lastWeek: last && !last.claimed ? { ...last, reward: allComersReward(last.wins, config) } : null,
      board: board(week, run),
      now: at,
    }
  },
  enterAllComers: () => mockGameAction((ctx) => {
    const result = enterAllComers(ctx)
    const week = result.extra!.week
    saveRun(newRun(week))
    saveDraw(week, draw({ ...ctx, state: result.state }, week, 1))
    return result
  }),
  setAllComersLineup: (formation, lineup) => mockGameAction(ctx => setAllComersLineup(ctx, formation, lineup)),
  playAllComers: seenRound => mockGameAction((ctx) => {
    const week = allComersWeek(ctx.now, config)
    const run = runs()[week]
    if (!run || ctx.state.allComers?.week !== week)
      throw new MockRuleError('Enter this week\'s All-Comers Cup first.')
    const round = run.ties.length + 1
    checkSeen(round, seenRound, 'That tie has been played. Here is your cup now.')
    const stored = draws()[week]
    const { opponent } = stored && stored.round === round ? stored : draw(ctx, week, round)
    const played = playAllComersTie({ run, cup: ctx, opponent, seed: `all-comers:${week}:${ctx.clubId}:${round}`, now: ctx.now })
    saveRun(played.run)
    saveDraw(week, runDone(played.run, config) ? null : draw(ctx, week, round + 1))
    return { state: ctx.state, ties: [played.game], extra: { run: played.run, tie: played.tie, outcome: played.outcome, opponent: publicOpponent(opponent) } }
  }),
  claimAllComers: week => mockGameAction((ctx) => {
    const run = runs()[week]
    if (!run)
      throw new MockRuleError('You did not play that week.')
    const result = claimAllComers(ctx, run)
    saveRun({ ...run, claimed: true })
    return result
  }),
}
