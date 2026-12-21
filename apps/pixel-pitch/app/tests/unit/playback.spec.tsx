import type { FixtureResult, MatchReport } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import type { PlaybackInput } from '@/features/game/lib/use-match-playback'
import type { ReplayMode } from '@/lib/replay-mode'
import { buildMatchReport, DEFAULT_CONFIG, evenSnapshot, playSnapshots, rivalSnapshot, teamSnapshot, tieFixture } from '@ld/pixel-pitch-core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { beatsOf } from '@/features/game/lib/beats'
import { autoClip, carryShown, holdIndexOf, revealedClips, scoreShown } from '@/features/game/lib/playback'
import { useMatchPlayback } from '@/features/game/lib/use-match-playback'
import { autoPlays, DEFAULT_REPLAY_MODE, replayMode, setReplayMode } from '@/lib/replay-mode'

// How a match is told: nothing revealed before its beat, the place kept when the saved report arrives or is revised,
// highlights opened once and only as the manager's setting asks, and nothing carried to another fixture.

const play = vi.hoisted(() => vi.fn())
vi.mock('@/lib/sound/sound', () => ({ play }))

const config = DEFAULT_CONFIG

/** A match with at least one goal and one chance that was not, its fixture and its saved report. */
function match(seed: string, no = 3): { fixture: FixtureResult, report: MatchReport } {
  for (let attempt = 0; ; attempt++) {
    const ours = evenSnapshot('2-2', 74)
    const theirs = evenSnapshot('1-2-1', 70)
    const key = `playback:${seed}:${attempt}`
    const outcome = playSnapshots(ours, theirs, key, config)
    const fixture = { ...tieFixture({ key, ours, opponent: { name: 'Emberland', rating: 70, formation: theirs.formation }, outcome, tier: 1, at: 1000 * no }), no }
    const report = buildMatchReport({ id: `league:${no}`, competition: 'league', fixture, ours: teamSnapshot({ name: 'Harbour Town', crest: 0, kit: { primary: '#1b66ef', secondary: '#f2fbff' }, formation: ours.formation, slots: [] }), theirs: rivalSnapshot(fixture, { crest: 5, kit: { primary: '#f33a50', secondary: '#24284a' } }), config })
    const goals = report.moments.filter(moment => moment.kind === 'goal' && moment.replay)
    const others = report.moments.filter(moment => moment.kind !== 'goal' && moment.replay)
    if (goals.length > 0 && others.length > 0)
      return { fixture, report }
  }
}

const { fixture, report } = match('a')
const beats = beatsOf(report.moments)
const firstGoal = report.moments.findIndex(moment => moment.kind === 'goal' && moment.replay)
const setupOf = (index: number) => beats.findIndex(beat => beat.moment === index && beat.part === 'setup') + 1
const outcomeOf = (index: number) => beats.findIndex(beat => beat.moment === index && beat.part === 'outcome') + 1

describe('what is revealed', () => {
  it('a chance only once its outcome is on screen, never a later one', () => {
    expect(revealedClips(report.moments, beats, setupOf(firstGoal), config).map(moment => moment.id)).not.toContain(report.moments[firstGoal].id)
    const after = revealedClips(report.moments, beats, outcomeOf(firstGoal), config)
    expect(after.at(-1)!.id).toBe(report.moments[firstGoal].id)
    expect(after.every(moment => report.moments.indexOf(moment) <= firstGoal)).toBe(true)
    expect(revealedClips(null, beats, outcomeOf(firstGoal), config)).toEqual([])
  })

  it('the score before a chance\'s outcome is the score before it', () => {
    const goal = report.moments[firstGoal]
    const before = report.moments[firstGoal - 1].score
    expect(scoreShown(report.moments, beats[setupOf(firstGoal) - 1], false, [9, 9])).toEqual(before)
    expect(scoreShown(report.moments, beats[outcomeOf(firstGoal) - 1], false, [9, 9])).toEqual(goal.score)
    expect(scoreShown(report.moments, beats[0], true, [9, 9])).toEqual([9, 9])
  })

  it('holds before a live moment\'s minute', () => {
    const minute = report.moments[firstGoal].minute
    const hold = holdIndexOf(beats, report.moments, minute)!
    expect(report.moments[beats[hold - 1].moment].minute).toBeLessThan(minute)
    expect(holdIndexOf(beats, report.moments, null)).toBeNull()
  })
})

describe('the moments changing under the telling', () => {
  it('a saved report arriving after the first goal keeps the same moment on screen', () => {
    const shown = outcomeOf(firstGoal)
    const arrived = report.moments.map(moment => ({ ...moment }))
    expect(carryShown(shown, { beats, moments: report.moments }, { beats: beatsOf(arrived), moments: arrived })).toBe(shown)
  })

  it('a revision that changes a later score keeps the place and reveals nothing new', () => {
    const shown = outcomeOf(firstGoal)
    const revised = report.moments.map((moment, index) => (index > firstGoal ? { ...moment, score: [moment.score[0] + 1, moment.score[1]] as [number, number] } : moment))
    const carried = carryShown(shown, { beats, moments: report.moments }, { beats: beatsOf(revised), moments: revised })
    expect(carried).toBe(shown)
    expect(scoreShown(revised, beatsOf(revised)[carried - 1], false, [0, 0])).toEqual(report.moments[firstGoal].score)
  })

  it('a moment that is not in the new list falls back to its minute, never further on', () => {
    const shown = outcomeOf(firstGoal)
    const renamed = report.moments.map(moment => ({ ...moment, id: `${moment.id}:new` }))
    const carried = carryShown(shown, { beats, moments: report.moments }, { beats: beatsOf(renamed), moments: renamed })
    expect(carried).toBeLessThanOrEqual(shown)
    expect(carried).toBeGreaterThan(0)
  })
})

describe('the replay setting', () => {
  beforeEach(() => {
    const kept = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('is Manual until the manager picks another, and is kept', () => {
    expect(DEFAULT_REPLAY_MODE).toBe('manual')
    expect(replayMode()).toBe('manual')
    setReplayMode('goals')
    expect(replayMode()).toBe('goals')
    localStorage.setItem('pixel-pitch:replay-mode', 'nonsense')
    expect(replayMode()).toBe('manual')
  })

  it('opens goals, key moments or every chance, from what has been told', () => {
    const goal = { kind: 'goal', score: [3, 0] } as const
    const close = { kind: 'save', score: [1, 1] } as const
    const wide = { kind: 'miss', score: [3, 0] } as const
    const pick = (mode: ReplayMode) => [goal, close, wide].map(moment => autoPlays(mode, moment))
    expect(pick('off')).toEqual([false, false, false])
    expect(pick('manual')).toEqual([false, false, false])
    expect(pick('goals')).toEqual([true, false, false])
    expect(pick('key')).toEqual([true, true, false])
    expect(pick('all')).toEqual([true, true, true])
  })

  it('opens a clip by itself once, only with motion allowed and not in a match kept to a clock', () => {
    const shown = outcomeOf(firstGoal)
    const revealed = revealedClips(report.moments, beats, shown, config)
    const current = report.moments[firstGoal]
    const base = { mode: 'goals' as ReplayMode, revealed, current, played: [] as string[], motion: true, timed: false }
    expect(autoClip(base)?.id).toBe(current.id)
    expect(autoClip({ ...base, played: [current.id] })).toBeNull()
    expect(autoClip({ ...base, motion: false })).toBeNull()
    expect(autoClip({ ...base, timed: true })).toBeNull()
    expect(autoClip({ ...base, mode: 'manual' })).toBeNull()
    // The setup on screen: its outcome is not out yet.
    expect(autoClip({ ...base, revealed: revealedClips(report.moments, beats, setupOf(firstGoal), config) })).toBeNull()
  })
})

describe('the telling on screen', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    play.mockReset()
  })
  afterEach(() => vi.useRealTimers())

  function wrapper({ children }: { children: ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } })
    client.setQueryData(['game-config'], config)
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
  const base = (over: Partial<PlaybackInput> = {}): PlaybackInput => ({ fixture, moments: report.moments, clips: report.moments, ended: false, onEnd: () => {}, speed: 1, holdAt: null, jump: false, timed: false, mode: 'goals', manual: false, reduced: false, ...over })
  const stepTo = (result: { current: ReturnType<typeof useMatchPlayback> }, shown: number) => {
    while (result.current.shown < shown) {
      const before = result.current.shown
      act(() => result.current.next())
      if (result.current.shown === before)
        break
    }
  }

  it('opens the first goal by itself once, and closing it does not open it again', () => {
    const { result } = renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base() })
    stepTo(result, outcomeOf(firstGoal))
    expect(result.current.clip?.id).toBe(report.moments[firstGoal].id)
    act(() => result.current.close())
    expect(result.current.clip).toBeNull()
  })

  it('skipped to full time as a clip opens: the clip closes and stays closed', () => {
    const { result, rerender } = renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base() })
    stepTo(result, outcomeOf(firstGoal))
    expect(result.current.clip).not.toBeNull()
    rerender(base({ ended: true }))
    expect(result.current.clip).toBeNull()
    expect(result.current.finished).toBe(true)
  })

  it('a report arriving after the first goal keeps its place and opens nothing twice', () => {
    const { result, rerender } = renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base({ clips: null, mode: 'manual' }) })
    stepTo(result, outcomeOf(firstGoal))
    const shown = result.current.shown
    const arrived = report.moments.map(moment => ({ ...moment }))
    rerender(base({ moments: arrived, clips: arrived, mode: 'manual' }))
    expect(result.current.shown).toBe(shown)
    expect(result.current.latest?.id).toBe(report.moments[firstGoal].id)
    expect(result.current.clip).toBeNull()
  })

  it('held for a live moment: nothing to watch, and the hold is said', () => {
    const onHold = vi.fn()
    const minute = report.moments[firstGoal].minute
    const { result } = renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base({ holdAt: minute, onHold }) })
    stepTo(result, beats.length)
    expect(result.current.holding).toBe(true)
    expect(result.current.available).toBe(false)
    expect(onHold).toHaveBeenCalled()
    expect(result.current.finished).toBe(false)
  })

  it('another fixture starts again from kick-off, with no clip and its own whistle', () => {
    const other = match('b', 4)
    const { result, rerender } = renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base() })
    stepTo(result, outcomeOf(firstGoal))
    play.mockReset()
    rerender(base({ fixture: other.fixture, moments: other.report.moments, clips: other.report.moments }))
    expect(result.current.shown).toBe(1)
    expect(result.current.clip).toBeNull()
    expect(play).toHaveBeenCalledWith('whistle_kickoff', 0.7)
  })

  it('a match opened already seen says nothing', () => {
    renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base({ ended: true }) })
    expect(play).not.toHaveBeenCalled()
  })

  it('with Off there is nothing to watch, and reduced motion opens nothing by itself', () => {
    const off = renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base({ mode: 'off' }) })
    stepTo(off.result, outcomeOf(firstGoal))
    expect(off.result.current.available).toBe(false)
    const still = renderHook(props => useMatchPlayback(props), { wrapper, initialProps: base({ manual: true }) })
    stepTo(still.result, outcomeOf(firstGoal))
    expect(still.result.current.clip).toBeNull()
    expect(still.result.current.latest?.id).toBe(report.moments[firstGoal].id)
  })
})
