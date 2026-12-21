import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, gameTick, middleOf, onScale, RoomError, scoreGuesses, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG

function start(players: number) {
  const table = new Table(players)
  table.send(0, { t: 'host.start', game: 'minute' })
  table.wait(config.room.introMs)
  return table
}

function set(table: Table, player: number, stage: 'answer' | 'guess', value: number, done = true) {
  return table.send(player, { t: 'minute.set', index: table.minute.index, stage, value, done })
}

describe('define "in a minute"', () => {
  it('finds the middle answer, halfway between the two middle ones for an even count', () => {
    expect(middleOf([5, 30, 10])).toBe(10)
    expect(middleOf([5, 30, 10, 20])).toBe(15)
    expect(middleOf([])).toBeNull()
  })

  it('takes only values the slider could give', () => {
    const question = { id: 'q', text: 'q', min: 0.5, max: 8, step: 0.5 }
    expect(onScale(question, 2.5)).toBe(true)
    expect(onScale(question, 2.3)).toBe(false)
    expect(onScale(question, 8.5)).toBe(false)
    expect(onScale(question, Number.NaN)).toBe(false)
  })

  it('scores the closest guesses 3, 2 and 1, with level guesses sharing', () => {
    expect(scoreGuesses({ a: 10, b: 12, c: 7, d: 30, e: 13 }, 11, config)).toEqual({ a: 3, b: 3, c: 0, d: 0, e: 1 })
    expect(scoreGuesses({ a: 10 }, null, config)).toEqual({})
  })

  it('leaves the game untouched by a tick that changes nothing once everyone is done', () => {
    const table = start(3)
    for (const player of [0, 1, 2])
      set(table, player, 'answer', 5)
    expect(table.minute.phase).toBe('answer')
    expect(gameTick(table.room, table.ctx).game).toBe(table.room.game)
  })

  it('asks for an answer, then a guess, then reveals everything and waits for the host', () => {
    const table = start(3)
    set(table, 0, 'answer', 5)
    set(table, 1, 'answer', 20)
    set(table, 2, 'answer', 40)
    table.wait(config.minute.settleMs)
    expect(table.minute.phase).toBe('guess')
    set(table, 0, 'guess', 20)
    set(table, 1, 'guess', 25)
    set(table, 2, 'guess', 10)
    table.wait(config.minute.settleMs)
    expect(table.minute.phase).toBe('reveal')
    expect(table.minute.reveal).toMatchObject({ middle: 20, gained: { p0: 3, p1: 2, p2: 1 } })
    table.wait(config.minute.revealIdleMs - 1_000)
    expect(table.minute.phase).toBe('reveal')
    table.send(0, { t: 'host.next' })
    expect(table.minute).toMatchObject({ phase: 'answer', index: 1 })
  })

  it('keeps everyone\'s answer secret until the reveal, yours included only on your phone', () => {
    const table = start(3)
    set(table, 0, 'answer', 12, false)
    set(table, 1, 'answer', 33)
    const seenBy0 = viewFor(table.room, 'p0', config).game!
    expect(seenBy0).toMatchObject({ kind: 'minute', yourAnswer: 12, done: ['p1'], reveal: null })
    expect(JSON.stringify(seenBy0)).not.toContain('33')
    expect(viewFor(table.room, null, config).game).toMatchObject({ yourAnswer: null })
  })

  it('lets a value move until Done, then locks it', () => {
    const table = start(3)
    set(table, 0, 'answer', 10, false)
    set(table, 0, 'answer', 15, true)
    set(table, 0, 'answer', 50, true)
    expect(table.minute.answers.p0).toBe(15)
  })

  it('refuses a value off the scale or for the wrong stage', () => {
    const table = start(3)
    expect(() => set(table, 0, 'answer', 61)).toThrow(RoomError)
    expect(() => set(table, 0, 'answer', 2.5)).toThrow(RoomError)
    expect(() => set(table, 0, 'guess', 10)).toThrow(RoomError)
  })

  it('goes on when the time is up, with or without answers, and nobody scores without a middle', () => {
    const table = start(3)
    table.wait(config.minute.answerMs)
    expect(table.minute.phase).toBe('guess')
    set(table, 0, 'guess', 10)
    table.wait(config.minute.guessMs)
    expect(table.minute.reveal).toMatchObject({ middle: null, gained: {} })
  })

  it('plays every question to the results and ranks by points', () => {
    const table = start(3)
    for (let question = 0; question < config.minute.questions; question++) {
      for (const player of [0, 1, 2])
        set(table, player, 'answer', 10 * (player + 1))
      table.wait(config.minute.settleMs)
      for (const player of [0, 1, 2])
        set(table, player, 'guess', player === 1 ? 20 : 50)
      table.wait(config.minute.settleMs)
      table.send(0, { t: 'host.next' })
    }
    expect(table.minute.phase).toBe('results')
    expect(table.minute.scores).toEqual({ p0: 2 * 5, p1: 3 * 5, p2: 2 * 5 })
    expect(table.room.lastGain.p1).toBe(config.leaderboard.points[0])
  })
})
