import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { andList, durationWords, inWords } from '@/lib/words'

/**
 * The words about a game come from the config it is played with. Here the config is changed, and the words must
 * follow: a number written into the copy by hand would still say the old one.
 */
vi.mock('@ld/roomsnug-core', async (importOriginal) => {
  const core = await importOriginal<typeof import('@ld/roomsnug-core')>()
  const config = structuredClone(core.DEFAULT_CONFIG)
  config.quiz.questionsPerGame = 7
  config.quiz.maxPoints = 250
  config.penalties.kicksEach = 3
  config.penalties.kickMs = 12_000
  config.penalties.columns = 4
  config.roastie.rounds = 4
  config.roastie.finalMultiplier = 3
  config.claim.drawMs = 30_000
  config.wait.clockShowMs = 3_000
  config.wait.distractFromRound = 1
  config.wait.perfectPoints = 50
  config.minute.guessPoints = [5, 3, 1]
  config.doodle.promptMs = 3_000
  config.doodle.turnMs = 10_000
  config.lost.shifts = [...config.lost.shifts, config.lost.shifts[0]]
  config.room.idleEndMs = 60 * 60 * 1000
  config.room.maxLifeMs = 2 * 24 * 60 * 60 * 1000
  config.room.hostPromoteAfterMs = 45_000
  config.room.maxPlayers = 10
  return { ...core, DEFAULT_CONFIG: config }
})

afterEach(cleanup)

describe('words for numbers', () => {
  it('writes small counts as words and lengths of time in the largest unit', () => {
    expect([inWords(0), inWords(6), inWords(12), inWords(13), inWords(2.5)]).toEqual(['zero', 'six', 'twelve', '13', '2.5'])
    expect([durationWords(24 * 60 * 60 * 1000), durationWords(2 * 60 * 60 * 1000), durationWords(60_000), durationWords(30_000), durationWords(90_000)])
      .toEqual(['a day', 'two hours', 'a minute', 'half a minute', '90 seconds'])
    expect([andList([]), andList(['3']), andList(['3', '2', '1'])]).toEqual(['', '3', '3, 2 and 1'])
  })
})

describe('game copy', () => {
  it('follows the config', async () => {
    const { GAME_INFO } = await import('@/config/games')
    const all = (kind: keyof typeof GAME_INFO) => [GAME_INFO[kind].detail, ...GAME_INFO[kind].how].join(' ')
    expect(all('quiz')).toContain('Seven questions')
    expect(all('quiz')).toContain('up to 250')
    expect(all('penalties')).toContain('best of three. 12 seconds a kick')
    expect(all('penalties')).toContain('one of eight spots')
    expect(all('roastie')).toContain('Four rounds. The last one counts triple')
    expect(all('claim')).toContain('30 seconds')
    expect(all('claim')).not.toContain('25 seconds')
    expect(all('wait')).toContain('after 3 seconds')
    expect(all('wait')).toContain('From round two')
    expect(all('minute')).toContain('score 5, 3 and 1')
    expect(all('doodle')).toContain('3 seconds to read the prompt, then 10 to draw')
    expect(all('lost')).toContain('Three 60-second shifts')
  })

  it('scores Wait for It out of its perfect points', async () => {
    const { waitRows } = await import('@/features/wait/wait-rows')
    const rows = waitRows({ rounds: 4, ranking: [{ playerId: 'a', rank: 1, score: 120 }] } as never)
    expect(rows[0].detail).toBe('120 of 200 for timing and chaos')
  })

  it('says when a room ends, from the room config', async () => {
    const { GoneScreen } = await import('@/features/room/StatusScreens')
    render(<MemoryRouter><GoneScreen reason="ended" /></MemoryRouter>)
    expect(screen.getByText(/Rooms close after an hour of quiet/)).toBeTruthy()
    const { HOW_IT_WORKS, PRIVACY } = await import('@/config/info-copy')
    const text = (sections: { body: unknown }[]) => sections.map(section => typeof section.body === 'string' ? section.body : '').join(' ')
    expect(text(PRIVACY)).toContain('an hour after it goes quiet, or two days after it started')
    expect(text(HOW_IT_WORKS)).toContain('Up to 10 can play')
    expect(text(HOW_IT_WORKS)).toContain('away for 45 seconds')
  })
})
