import { describe, expect, it } from 'vitest'
import { chainForTurn, DEFAULT_CONFIG, HIDDEN_NAME, kickRoles, parseClientMessage, viewFor } from '../src'
import { answerTo, line, Table } from './helpers'

const config = DEFAULT_CONFIG

describe('redaction: what a phone is sent', () => {
  it('never holds the correct answer or anyone else\'s choice during a question', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz' })
    table.wait(config.room.introMs)
    const { index, questionIds } = table.quiz
    const right = answerTo(questionIds[index])
    table.now += config.room.leadMs + 1_000
    table.send(0, { t: 'quiz.answer', index, choice: right, elapsedMs: 1_000 })
    for (const viewer of ['p0', 'p1', null]) {
      const view = viewFor(table.room, viewer, config)
      const game = view.game!
      if (game.kind !== 'quiz')
        throw new Error('expected a quiz')
      expect(game.reveal).toBeNull()
      expect(game.answered).toEqual(['p0'])
      expect(game.yourChoice).toBe(viewer === 'p0' ? right : null)
      const sent = JSON.stringify(view)
      expect(sent).not.toContain('"answer"')
      expect(sent).not.toContain('"answers"')
      expect(sent).not.toContain('questionIds')
      expect(sent).not.toContain('deviceHash')
    }
    table.send(1, { t: 'quiz.answer', index, choice: (right + 1) % 4, elapsedMs: 1_000 })
    table.send(2, { t: 'quiz.answer', index, choice: right, elapsedMs: 1_000 })
    const after = viewFor(table.room, 'p1', config).game!
    expect(after.kind === 'quiz' && after.reveal).toMatchObject({ answer: right, picks: { p0: right, p1: (right + 1) % 4, p2: right }, yourElapsedMs: 1_000 })
  })

  it('shows a drawer only the chain that is theirs this turn, and the big screen none', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'doodle' })
    table.wait(config.room.introMs)
    table.wait(config.doodle.promptMs)
    const [first, second] = table.doodle.order
    table.send(first, { t: 'doodle.submit', chainId: chainForTurn(table.doodle, first)!.id, strokes: line(77) })
    const mine = viewFor(table.room, second, config).game!
    if (mine.kind !== 'doodle')
      throw new Error('expected doodle')
    expect(mine.chains).toEqual([])
    expect(mine.yourChain?.starterId).toBe(second)
    expect(JSON.stringify(viewFor(table.room, second, config))).not.toContain('77')
    const screen = viewFor(table.room, null, config).game!
    expect(screen.kind === 'doodle' && screen.yourChain).toBeNull()
    expect(JSON.stringify(viewFor(table.room, null, config))).not.toContain('"strokes"')
  })

  it('hides a penalty choice from the other player until the kick resolves', () => {
    const table = new Table(2)
    table.send(0, { t: 'host.start', game: 'penalties' })
    table.wait(config.room.introMs)
    const [match] = table.penalties.matches
    const { shooter, keeper } = kickRoles(match, 0)
    table.send(shooter, { t: 'pens.choose', kick: 0, zone: 5 })
    const theirs = viewFor(table.room, keeper, config).game!
    if (theirs.kind !== 'penalties')
      throw new Error('expected penalties')
    expect(theirs.yourChoice).toBeNull()
    expect(theirs.matches[0].chosen).toEqual([shooter])
    expect(JSON.stringify(theirs)).not.toContain('"choices"')
    const own = viewFor(table.room, shooter, config).game!
    expect(own.kind === 'penalties' && own.yourChoice).toBe(5)
  })
})

describe('report and block', () => {
  it('hides a reported name for the reporter at once, and for the room after two reports', () => {
    const table = new Table(4)
    const effects = table.send(1, { t: 'report', targetPlayerId: 'p0' })
    expect(effects[0]).toMatchObject({ t: 'report', kind: 'name', reporterHash: 'd1', targetHash: 'd0', snapshot: { name: 'Sam' } })
    const nameFor = (viewer: string) => viewFor(table.room, viewer, config).players[0].name
    expect(nameFor('p1')).toBe(HIDDEN_NAME)
    expect(nameFor('p2')).toBe('Sam')
    expect(nameFor('p0')).toBe('Sam')
    // The same player reporting twice counts once.
    expect(table.send(1, { t: 'report', targetPlayerId: 'p0' })).toEqual([])
    expect(nameFor('p2')).toBe('Sam')
    table.send(2, { t: 'report', targetPlayerId: 'p0' })
    expect(nameFor('p3')).toBe(HIDDEN_NAME)
    expect(() => table.send(0, { t: 'report', targetPlayerId: 'p0' })).toThrow(/isn't in the room/)
  })

  it('hides a reported drawing, and saves a copy with who drew what', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'doodle' })
    table.wait(config.room.introMs)
    table.wait(config.doodle.promptMs)
    while (table.doodle.phase === 'draw' || table.doodle.phase === 'prompt') {
      if (table.doodle.phase === 'prompt')
        table.wait(config.doodle.promptMs)
      const state = table.doodle
      for (const id of state.order)
        table.send(id, { t: 'doodle.submit', chainId: chainForTurn(state, id)!.id, strokes: line() })
    }
    const chain = table.doodle.chains[0]
    const reporter = table.doodle.order.find(id => id !== chain.starterId)!
    const effects = table.send(reporter, { t: 'report', targetPlayerId: chain.starterId, chainId: chain.id })
    expect(effects[0]).toMatchObject({ t: 'report', kind: 'drawing', snapshot: { prompt: chain.prompt } })
    const chainFor = (viewer: string) => {
      const game = viewFor(table.room, viewer, config).game!
      return game.kind === 'doodle' ? game.chains[0] : null
    }
    expect(chainFor(reporter)).toMatchObject({ hidden: true, layers: [] })
    expect(chainFor(chain.starterId)).toMatchObject({ hidden: false })
    expect(chainFor(chain.starterId)!.layers).toHaveLength(3)
  })

  it('hides a blocked player\'s name and strokes for the blocker only', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'doodle' })
    table.wait(config.room.introMs)
    table.wait(config.doodle.promptMs)
    while (table.doodle.phase === 'draw' || table.doodle.phase === 'prompt') {
      if (table.doodle.phase === 'prompt')
        table.wait(config.doodle.promptMs)
      const state = table.doodle
      for (const id of state.order)
        table.send(id, { t: 'doodle.submit', chainId: chainForTurn(state, id)!.id, strokes: line() })
    }
    table.send(1, { t: 'block', playerId: 'p2' })
    const blocker = viewFor(table.room, 'p1', config)
    expect(blocker.blocked).toEqual(['p2'])
    expect(blocker.players.find(player => player.id === 'p2')).toMatchObject({ name: HIDDEN_NAME, hidden: true })
    const layers = (viewer: string) => {
      const game = viewFor(table.room, viewer, config).game!
      return game.kind === 'doodle' ? game.chains.flatMap(chain => chain.layers) : []
    }
    expect(layers('p1').filter(layer => layer.playerId === 'p2').every(layer => layer.strokes.length === 0)).toBe(true)
    expect(layers('p1').filter(layer => layer.playerId !== 'p2').every(layer => layer.strokes.length === 1)).toBe(true)
    expect(layers('p0').every(layer => layer.strokes.length === 1)).toBe(true)
    expect(viewFor(table.room, 'p0', config).players.find(player => player.id === 'p2')?.name).toBe('Nan')
  })
})

describe('protocol', () => {
  it('accepts well-formed messages', () => {
    expect(parseClientMessage({ t: 'ping', t0: 12 })).toEqual({ t: 'ping', t0: 12 })
    expect(parseClientMessage({ t: 'quiz.answer', index: 3, choice: 1, elapsedMs: 3200 })).toBeTruthy()
    expect(parseClientMessage({ t: 'hello', name: 'Beth', counter: 2, agreed: true, deviceId: 'device-123' })).toBeTruthy()
    expect(parseClientMessage({ t: 'hello', deviceId: 'device-123', spectator: true })).toBeTruthy()
  })

  it('drops anything invalid', () => {
    const bad: unknown[] = [
      null,
      'ping',
      {},
      { t: 'nope' },
      { t: 'ping' },
      { t: 'quiz.answer', index: -1, choice: 0, elapsedMs: 1 },
      { t: 'quiz.answer', index: 0, choice: 1.5, elapsedMs: 1 },
      { t: 'quiz.answer', index: 0, choice: '1', elapsedMs: 1 },
      { t: 'host.start', game: 'poker' },
      { t: 'host.kick' },
      { t: 'doodle.submit', chainId: 'c', strokes: '<svg/>' },
      { t: 'hello', name: 'x'.repeat(65), deviceId: 'device-123' },
      { t: 'hello', name: 'Beth' },
      { t: 'report', targetPlayerId: '' },
    ]
    for (const message of bad)
      expect(parseClientMessage(message), JSON.stringify(message)).toBeNull()
  })

  it('refuses a move for a game that is not running, and anything from someone not in the room', () => {
    const table = new Table(2)
    expect(() => table.send(0, { t: 'quiz.answer', index: 0, choice: 0, elapsedMs: 0 })).toThrow(/can't be done right now/)
    table.send(0, { t: 'host.start', game: 'quiz' })
    expect(() => table.send(0, { t: 'pens.choose', kick: 0, zone: 0 })).toThrow(/can't be done right now/)
    expect(() => table.send('stranger', { t: 'host.next' })).toThrow(/not in this room/)
  })
})
