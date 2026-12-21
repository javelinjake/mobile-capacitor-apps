import { describe, expect, it } from 'vitest'
import { awardRoomPoints, DEFAULT_CONFIG, finishingPlaces, isSuddenDeath, kickRoles, pointsForPlace, RoomError } from '../src'
import { answerTo, NAMES, Table } from './helpers'

const config = DEFAULT_CONFIG

describe('quiz pace and category', () => {
  it('runs by itself when no pace is sent, as a room from an older phone expects', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz' })
    expect(table.quiz.pace).toBe('quick')
  })

  it('waits for the host on the relaxed pace, and moves on when the host says Next', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz', pace: 'manual' })
    expect(table.quiz.pace).toBe('manual')
    table.wait(config.room.introMs)
    table.wait(config.room.leadMs + config.quiz.answerMs)
    expect(table.quiz.phase).toBe('reveal')
    table.wait(config.quiz.revealMs * 3)
    expect(table.quiz).toMatchObject({ phase: 'reveal', index: 0 })
    table.send(0, { t: 'host.next' })
    expect(table.quiz).toMatchObject({ phase: 'question', index: 1 })
  })

  it('moves on by itself once a manual room has been idle too long', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz', pace: 'manual' })
    table.wait(config.room.introMs + config.room.leadMs + config.quiz.answerMs)
    table.wait(config.quiz.manualIdleMs)
    expect(table.quiz).toMatchObject({ phase: 'question', index: 1 })
  })

  it('asks only the chosen category, and Mixed asks them all', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz', category: 'music' })
    const ids = table.quiz.questionIds
    expect(ids).toHaveLength(10)
    expect(ids.every(id => Number(id.split('-')[1]) % 2 === 1)).toBe(true)
    const mixed = new Table(3)
    mixed.send(0, { t: 'host.start', game: 'quiz', category: 'mixed' })
    expect(new Set(mixed.quiz.questionIds.map(id => Number(id.split('-')[1]) % 2)).size).toBe(2)
  })

  it('takes extra time from the start message', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz', extraTime: true })
    expect(table.room.extraTime).toBe(true)
  })
})

describe('doodle prompt phase', () => {
  it('shows the prompt for two seconds before every turn, then the 8 second pad', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'doodle' })
    table.wait(config.room.introMs)
    expect(table.doodle.phase).toBe('prompt')
    expect(table.doodle.deadlineAt - table.now).toBe(config.doodle.promptMs)
    table.wait(config.doodle.promptMs)
    expect(table.doodle.phase).toBe('draw')
    expect(table.doodle.deadlineAt - table.now).toBe(config.doodle.turnMs)
    expect(config.doodle.turnMs).toBe(8_000)
  })
})

describe('penalties sudden death', () => {
  const toSuddenDeath = () => {
    const table = new Table(2)
    table.send(0, { t: 'host.start', game: 'penalties' })
    table.wait(config.room.introMs)
    // Every shot a goal (shooter high left, keeper dives right) until it is level after five each.
    for (let kick = 0; kick < config.penalties.kicksEach * 2; kick++) {
      const [match] = table.penalties.matches
      const { shooter, keeper } = kickRoles(match, table.penalties.kick)
      table.send(shooter, { t: 'pens.choose', kick: table.penalties.kick, zone: 0 })
      table.send(keeper, { t: 'pens.choose', kick: table.penalties.kick, zone: 2 })
      table.wait(config.penalties.resolveMs)
    }
    return table
  }

  it('goes red after five each, with three spots and a shorter clock', () => {
    const table = toSuddenDeath()
    expect(table.penalties.phase).toBe('aim')
    expect(isSuddenDeath(table.penalties.kick, config)).toBe(true)
    expect(table.penalties.deadlineAt - table.now).toBe(config.penalties.suddenDeathKickMs)
    const [match] = table.penalties.matches
    const { shooter } = kickRoles(match, table.penalties.kick)
    expect(() => table.send(shooter, { t: 'pens.choose', kick: table.penalties.kick, zone: 3 })).toThrow(RoomError)
    table.send(shooter, { t: 'pens.choose', kick: table.penalties.kick, zone: 2 })
  })
})

describe('colours and seats', () => {
  it('lets colours repeat but never an icon, and holds twelve players', () => {
    const table = new Table(0)
    for (let index = 0; index < config.room.maxPlayers - 1; index++)
      table.join(index, { color: 0 })
    expect(() => table.join(11, { color: 0, counter: 0 })).toThrow(RoomError)
    table.join(11, { color: 0 })
    expect(table.room.players).toHaveLength(12)
    expect(new Set(table.room.players.map(player => player.color))).toEqual(new Set([0]))
  })

  it('refuses a colour or icon off the lists', () => {
    const table = new Table(0)
    expect(() => table.join(0, { color: config.room.colors })).toThrow(RoomError)
    expect(() => table.join(0, { counter: config.room.icons })).toThrow(RoomError)
    expect(NAMES).toHaveLength(12)
  })
})

describe('room leaderboard', () => {
  it('pays by place and shares a place on a tie', () => {
    expect(pointsForPlace(1, config)).toBe(100)
    expect(pointsForPlace(2, config)).toBe(70)
    expect(pointsForPlace(40, config)).toBe(10)
  })

  it('adds a finished quiz to the board once, for seated players only', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz', pace: 'quick' })
    table.wait(config.room.introMs)
    for (let index = 0; index < 10; index++) {
      const { questionIds } = table.quiz
      table.now += config.room.leadMs + 1_000
      table.send(0, { t: 'quiz.answer', index, choice: answerTo(questionIds[index]), elapsedMs: 1_000 })
      table.wait(config.quiz.answerMs + config.quiz.revealMs)
    }
    expect(table.room.game?.kind === 'quiz' && table.quiz.phase).toBe('results')
    expect(table.room.gamesPlayed).toBe(1)
    expect(table.room.scores.p0).toBe(100)
    expect(table.room.lastGain.p0).toBe(100)
    expect(table.room.scores.p1).toBeGreaterThanOrEqual(0)
    const places = finishingPlaces(table.room, config)
    expect(places.find(place => place.playerId === 'p0')?.rank).toBe(1)
    // Not added twice by a later tick.
    table.wait(10_000)
    expect(table.room.scores.p0).toBe(100)
    expect(awardRoomPoints(table.room, config).gamesPlayed).toBe(2)
  })

  const doodleVotes = (votes: (starters: string[]) => [string, string][][]) => {
    const table = new Table(4)
    table.send(0, { t: 'host.start', game: 'doodle' })
    table.wait(config.room.introMs)
    while (table.doodle.phase !== 'vote')
      table.wait(config.doodle.promptMs + config.doodle.turnMs + config.doodle.submitGraceMs + config.doodle.revealMs)
    const starters = table.doodle.order
    const chainOf = (id: string) => table.doodle.chains.find(chain => chain.starterId === id)!.id
    votes(starters).forEach((award, awardIndex) => {
      for (const [voter, starter] of award)
        table.send(voter, { t: 'doodle.vote', awardIndex, chainId: chainOf(starter) })
      table.wait(config.doodle.voteMs)
    })
    return { table, starters }
  }

  it('ranks Doodle Relay by the awards each starter\'s chain won, then by votes', () => {
    const { table, starters } = doodleVotes(([a, b, c, d]) => [
      [[b, a], [c, a], [d, b]],
      [[b, a], [c, b], [d, c], [a, d]],
      [[a, c]],
    ])
    const [a, b, c, d] = starters
    expect(table.doodle.phase).toBe('results')
    const rank = Object.fromEntries(finishingPlaces(table.room, config).map(place => [place.playerId, place.rank]))
    // Award 1 to a; award 2 a four-way tie; award 3 to c. a and c have two awards each, a with more votes (3 to 2);
    // b and d have one each, b with more votes (2 to 1).
    expect(rank).toEqual({ [a]: 1, [c]: 2, [b]: 3, [d]: 4 })
    expect(table.room.lastGain[a]).toBe(100)
  })

  it('gives no Doodle Relay places when nobody voted', () => {
    const { table } = doodleVotes(() => [[], [], []])
    expect(finishingPlaces(table.room, config)).toEqual([])
    expect(table.room.gamesPlayed).toBe(1)
    expect(table.room.lastGain).toEqual({})
  })
})

describe('the room board when the host ends the last question', () => {
  it('adds the points once, whether the clock or the host brought the results', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz', pace: 'manual' })
    table.wait(config.room.introMs)
    for (let index = 0; index < 10; index++) {
      table.wait(config.room.leadMs + config.quiz.answerMs)
      expect(table.quiz.phase).toBe('reveal')
      const effects = table.send(0, { t: 'host.next' })
      expect(effects.some(effect => effect.t === 'event' && effect.name === 'game_finished')).toBe(index === 9)
    }
    expect(table.quiz.phase).toBe('results')
    expect(table.room.gamesPlayed).toBe(1)
    expect(Object.keys(table.room.lastGain)).toHaveLength(3)
  })
})
