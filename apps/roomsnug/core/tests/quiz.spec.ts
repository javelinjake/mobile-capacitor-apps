import { describe, expect, it } from 'vitest'
import { acceptedElapsed, DEFAULT_CONFIG, quizPoints, quizRanking, RoomError } from '../src'
import { answerTo, Table } from './helpers'

const config = DEFAULT_CONFIG

describe('quiz scoring', () => {
  it('pays 100, less 10 for every full 2 seconds, never below 50', () => {
    expect(quizPoints(0, config)).toBe(100)
    expect(quizPoints(1_999, config)).toBe(100)
    expect(quizPoints(3_200, config)).toBe(90)
    expect(quizPoints(9_999, config)).toBe(60)
    expect(quizPoints(10_000, config)).toBe(50)
    expect(quizPoints(19_999, config)).toBe(50)
  })

  it('believes the phone only when it agrees with what the server saw', () => {
    const allowance = { earlyMs: config.quiz.clientEarlyAllowanceMs, lateMs: config.quiz.clientLateAllowanceMs }
    // The phone says 3.2 s and the message arrived at 3.5 s: a slow network. Believed.
    expect(acceptedElapsed(3_200, 3_500, 20_000, allowance)).toBe(3_200)
    // Claims to be far quicker than the server could have seen: not believed.
    expect(acceptedElapsed(200, 6_000, 20_000, allowance)).toBe(6_000)
    // Slower than the server saw by more than clock error: not believed.
    expect(acceptedElapsed(5_000, 3_000, 20_000, allowance)).toBe(3_000)
    expect(acceptedElapsed(-5, 3_000, 20_000, allowance)).toBe(3_000)
    expect(acceptedElapsed(Number.NaN, 3_000, 20_000, allowance)).toBe(3_000)
    expect(acceptedElapsed('1' as unknown as number, 3_000, 20_000, allowance)).toBe(3_000)
  })

  it('breaks ties on correct answers, then time, then shares the place', () => {
    const state = {
      players: ['a', 'b', 'c', 'd', 'e'],
      scores: { a: 300, b: 300, c: 300, d: 300, e: 100 },
      correct: { a: 4, b: 3, c: 3, d: 3, e: 1 },
      timeMs: { a: 30_000, b: 20_000, c: 25_000, d: 25_040, e: 0 },
    }
    const ranking = quizRanking(state, config)
    expect(ranking.map(row => [row.playerId, row.rank])).toEqual([['a', 1], ['b', 2], ['c', 3], ['d', 3], ['e', 5]])
  })
})

describe('a quiz game', () => {
  const start = (players = 3) => {
    const table = new Table(players)
    table.send(0, { t: 'host.start', game: 'quiz', pace: 'quick' })
    return table
  }

  it('starts with an intro card, then asks ten questions and ends on results', () => {
    const table = start()
    expect(table.quiz.phase).toBe('intro')
    expect(table.quiz.questionIds).toHaveLength(10)
    table.wait(config.room.introMs)
    expect(table.quiz.phase).toBe('question')
    for (let index = 0; index < 10; index++) {
      expect(table.quiz.index).toBe(index)
      table.wait(config.room.leadMs + config.quiz.answerMs)
      expect(table.quiz.phase).toBe('reveal')
      table.wait(config.quiz.revealMs)
    }
    expect(table.quiz.phase).toBe('results')
  })

  it('locks in the first answer and ends the question once everyone here has answered', () => {
    const table = start()
    table.wait(config.room.introMs)
    const { index, questionIds } = table.quiz
    const right = answerTo(questionIds[index])
    table.now += config.room.leadMs + 3_200
    table.send(0, { t: 'quiz.answer', index, choice: right, elapsedMs: 3_200 })
    table.send(0, { t: 'quiz.answer', index, choice: (right + 1) % 4, elapsedMs: 3_300 })
    expect(table.quiz.answers.p0.choice).toBe(right)
    table.send(1, { t: 'quiz.answer', index, choice: (right + 1) % 4, elapsedMs: 3_200 })
    expect(table.quiz.phase).toBe('question')
    table.send(2, { t: 'quiz.answer', index, choice: right, elapsedMs: 3_200 })
    expect(table.quiz.phase).toBe('reveal')
    expect(table.quiz.scores).toEqual({ p0: 90, p1: 0, p2: 90 })
    expect(table.quiz.correct).toEqual({ p0: 1, p1: 0, p2: 1 })
    expect(table.quiz.reveal).toMatchObject({ answer: right, noAnswer: [] })
  })

  it('records no answer for an away player, with the reason, and does not wait for them', () => {
    const table = start()
    table.wait(config.room.introMs)
    table.apply({ t: 'gone', playerId: 'p2' })
    const { index } = table.quiz
    table.now += config.room.leadMs + 1_000
    table.send(0, { t: 'quiz.answer', index, choice: 0, elapsedMs: 1_000 })
    table.send(1, { t: 'quiz.answer', index, choice: 0, elapsedMs: 1_000 })
    expect(table.quiz.phase).toBe('reveal')
    expect(table.quiz.reveal?.noAnswer).toEqual([{ playerId: 'p2', reason: 'away' }])
  })

  it('says a player who was here ran out of time', () => {
    const table = start()
    table.wait(config.room.introMs)
    table.wait(config.room.leadMs + config.quiz.answerMs)
    expect(table.quiz.reveal?.noAnswer.map(item => item.reason)).toEqual(['time', 'time', 'time'])
    expect(table.quiz.scores).toEqual({ p0: 0, p1: 0, p2: 0 })
  })

  it('refuses an answer for another question, an unknown option or after the deadline', () => {
    const table = start()
    table.wait(config.room.introMs)
    const { index } = table.quiz
    expect(() => table.send(0, { t: 'quiz.answer', index: index + 1, choice: 0, elapsedMs: 0 })).toThrow(RoomError)
    expect(() => table.send(0, { t: 'quiz.answer', index, choice: 4, elapsedMs: 0 })).toThrow(RoomError)
    table.now = table.quiz.deadlineAt + 1
    expect(() => table.send(0, { t: 'quiz.answer', index, choice: 0, elapsedMs: 0 })).toThrow(RoomError)
  })

  it('never repeats a question within a room until the pack runs out', () => {
    const table = start(2)
    const first = table.quiz.questionIds
    table.send(0, { t: 'host.end' })
    table.send(0, { t: 'host.start', game: 'quiz' })
    const second = table.quiz.questionIds
    expect(second.filter(id => first.includes(id))).toEqual([])
    // 25 questions: the third game cannot be all new, so the pack starts again.
    table.send(0, { t: 'host.end' })
    table.send(0, { t: 'host.start', game: 'quiz' })
    expect(table.quiz.questionIds).toHaveLength(10)
    expect(new Set(table.quiz.questionIds).size).toBe(10)
  })

  it('lets the host skip the intro and the reveal, and nothing else', () => {
    const table = start()
    expect(() => table.send(1, { t: 'host.next' })).toThrow(/Only the host/)
    table.send(0, { t: 'host.next' })
    expect(table.quiz.phase).toBe('question')
    expect(() => table.send(0, { t: 'host.next' })).toThrow(RoomError)
    table.wait(config.room.leadMs + config.quiz.answerMs)
    table.send(0, { t: 'host.next' })
    expect(table.quiz).toMatchObject({ phase: 'question', index: 1 })
  })

  it('gives a rejoining player the time that is left', () => {
    const table = start()
    table.wait(config.room.introMs)
    const deadline = table.quiz.deadlineAt
    table.apply({ t: 'gone', playerId: 'p1' })
    table.now += 4_000
    table.apply({ t: 'rejoin', playerId: 'p1' })
    expect(table.quiz.deadlineAt).toBe(deadline)
    table.send(1, { t: 'quiz.answer', index: table.quiz.index, choice: 0, elapsedMs: 3_300 })
    expect(table.quiz.answers.p1).toBeTruthy()
  })
})
