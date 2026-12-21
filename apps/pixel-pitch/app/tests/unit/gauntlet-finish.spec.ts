import type { GameResponse, GauntletFinish, GauntletRun, GauntletView } from '@ld/pixel-pitch-core'
import type { FinishDeps } from '@/features/game/lib/gauntlet-finish'
import { ApiError } from '@ld/api-client'
import { describe, expect, it } from 'vitest'
import { finishMayRetry, finishReliably, savedFinish } from '@/features/game/lib/gauntlet-finish'
import { runOfWeek } from '@/features/game/lib/use-gauntlet-finish'

// Finishing a Gauntlet match: one key and one body for every send of a match, sent again after a lost answer, and read
// back from the saved run when the server refuses it.

const settled = (matchId: string) => ({ matchId, rung: 3, goalsFor: 2, goalsAgainst: 1, result: 'win' as const, scored: true, cleared: 3, rewards: [] })
const run = (last: ReturnType<typeof settled> | null, match: GauntletRun['match'] = null) => ({ week: 7, ladder: 'mixed', rung: 4, start: 1, winless: 0, played: 3, clearedAt: 1, match, last }) as GauntletRun
const answer = (matchId: string) => ({ ...settled(matchId), run: run(settled(matchId)), club: {}, cards: [], fixtures: [], events: [], now: 0, configVersion: 1 }) as unknown as GameResponse & GauntletFinish
const refusedWith = (code: string) => new ApiError(400, 'Refused', { errors: [{ message: 'Refused', data: { code } }] })

/** An answer that never comes: the send throws this. */
function fails(error: unknown): () => never {
  return () => {
    throw error
  }
}

/** A fake api: answers (or throws) in turn, and notes the key and taps of every send. */
function fake(answers: Array<(key: string) => GameResponse & GauntletFinish>, saved: GauntletRun | null = null) {
  const sends: Array<{ key: string, taps: unknown }> = []
  const waits: number[] = []
  let reads = 0
  const deps: FinishDeps = {
    clubId: 1,
    send: async (key, taps) => {
      sends.push({ key, taps })
      const next = answers.shift()
      if (!next)
        throw new Error('No more answers.')
      return next(key)
    },
    read: async () => {
      reads++
      return saved
    },
    wait: async (ms) => {
      waits.push(ms)
    },
    active: () => true,
  }
  return { deps, sends, waits, reads: () => reads }
}

describe('finishing a Gauntlet match', () => {
  it('sends again with the same key and taps after a lost answer, and shows the answer it then gets', async () => {
    const { deps, sends, waits } = fake([
      fails(new TypeError('Failed to fetch')),
      fails(new ApiError(503, 'Unavailable')),
      () => answer('7:mixed:3'),
    ])
    const outcome = await finishReliably({ id: '7:mixed:3' }, [120, 340], deps)
    expect(outcome).toMatchObject({ kind: 'finished', finish: { matchId: '7:mixed:3', cleared: 3 } })
    expect(sends).toHaveLength(3)
    expect(new Set(sends.map(send => send.key)).size).toBe(1)
    expect(sends.every(send => JSON.stringify(send.taps) === '[120,340]')).toBe(true)
    expect(waits).toEqual([1000, 2000])
  })

  it('keeps the first finish for a match: a later send (the screen opened again) uses its key and taps', async () => {
    const first = fake([fails(new TypeError('Failed to fetch'))])
    first.deps.active = () => first.sends.length < 1
    expect(await finishReliably({ id: '7:mixed:9' }, [1, 2, 3], first.deps)).toEqual({ kind: 'stopped' })
    const otherClub = fake([() => answer('7:mixed:9')])
    await finishReliably({ id: '7:mixed:9' }, null, { ...otherClub.deps, clubId: 2 })
    expect(otherClub.sends[0].taps).toBeNull()
    expect(otherClub.sends[0].key).not.toBe(first.sends[0].key)
    const again = fake([() => answer('7:mixed:9')])
    await finishReliably({ id: '7:mixed:9' }, null, again.deps)
    expect(again.sends).toEqual([{ key: first.sends[0].key, taps: [1, 2, 3] }])
  })

  it('stops at a refusal, and shows the saved result when the match was settled after all', async () => {
    const saved = fake([fails(refusedWith('gauntlet-match-settled'))], run(settled('7:mixed:4')))
    const outcome = await finishReliably({ id: '7:mixed:4' }, null, saved.deps)
    expect(outcome).toMatchObject({ kind: 'finished', response: null, finish: { matchId: '7:mixed:4', goalsFor: 2, run: { rung: 4 } } })
    expect(saved.sends).toHaveLength(1)

    // Settled is not this match (the run moved on without it): refused, and not sent again.
    const other = fake([fails(refusedWith('gauntlet-no-match'))], run(settled('7:mixed:6')))
    const refused = await finishReliably({ id: '7:mixed:5' }, null, other.deps)
    expect(refused.kind).toBe('refused')
    expect(other.sends).toHaveLength(1)
  })

  it('looks at the saved run while it keeps failing, and stops when it shows the match settled', async () => {
    const failing = fails(new TypeError('Failed to fetch'))
    const { deps, sends, reads } = fake([failing, failing, failing, failing], run(settled('7:mixed:8')))
    const outcome = await finishReliably({ id: '7:mixed:8' }, null, deps)
    expect(outcome).toMatchObject({ kind: 'finished', response: null })
    expect(sends).toHaveLength(3)
    expect(reads()).toBe(1)
  })

  it('tells a dropped connection or a busy server from a refusal', () => {
    expect(finishMayRetry(new TypeError('Failed to fetch'))).toBe(true)
    expect([500, 502, 408, 409, 429].map(status => finishMayRetry(new ApiError(status, 'x')))).toEqual([true, true, true, true, true])
    expect(finishMayRetry(refusedWith('too-fast'))).toBe(true)
    expect(finishMayRetry(refusedWith('gauntlet-match-settled'))).toBe(false)
    expect(finishMayRetry(new ApiError(401, 'Sign in'))).toBe(false)
    expect(savedFinish(run(null), '7:mixed:1')).toBeNull()
  })

  it('reads the match\'s own week: last week\'s run once Monday\'s reset has passed, and nothing older', async () => {
    const lastWeek = run(settled('7:mixed:3'))
    const view = (week: number) => ({ week, ladders: [{ ladder: 'mixed', run: { ...lastWeek, week: 8, last: null }, lastWeekRun: lastWeek }] }) as unknown as GauntletView
    expect(runOfWeek(view(7), 'mixed', 7)).toMatchObject({ week: 8 })
    expect(runOfWeek(view(8), 'mixed', 7)).toBe(lastWeek)
    expect(runOfWeek(view(9), 'mixed', 7)).toBeNull()
    expect(runOfWeek(view(8), 'nations', 7)).toBeNull()

    // A finish refused after the reset (another device's kick-off settled it) shows last week's saved result.
    const { deps } = fake([fails(refusedWith('gauntlet-match-settled'))])
    deps.read = async () => runOfWeek(view(8), 'mixed', 7)
    expect(await finishReliably({ id: '7:mixed:3' }, [5], deps)).toMatchObject({ kind: 'finished', response: null, finish: { matchId: '7:mixed:3', run: { week: 7 } } })
  })
})
