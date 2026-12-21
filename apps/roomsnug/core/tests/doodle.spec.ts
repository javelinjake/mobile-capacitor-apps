import { describe, expect, it } from 'vitest'
import { chainForTurn, DEFAULT_CONFIG, RoomError } from '../src'
import { line, Table } from './helpers'

const config = DEFAULT_CONFIG

function start(players: number) {
  const table = new Table(players)
  table.send(0, { t: 'host.start', game: 'doodle' })
  table.wait(config.room.introMs)
  table.wait(config.doodle.promptMs)
  return table
}

/** Waits out the prompt popup that opens each turn. */
function openDraw(table: Table) {
  if (table.doodle.phase === 'prompt')
    table.wait(config.doodle.promptMs)
}

/** Everyone draws a line on the chain that is theirs this turn. */
function drawTurn(table: Table, except: string[] = []) {
  openDraw(table)
  const state = table.doodle
  for (const id of state.order) {
    if (except.includes(id) || table.doodle.phase !== 'draw' || table.doodle.turn !== state.turn)
      continue
    table.send(id, { t: 'doodle.submit', chainId: chainForTurn(state, id)!.id, strokes: line() })
  }
}

describe('doodle relay', () => {
  it('needs at least three players', () => {
    const table = new Table(2)
    expect(() => table.send(0, { t: 'host.start', game: 'doodle' })).toThrow(/needs more players/)
  })

  it('gives each player their own chain first, then passes every chain down the line', () => {
    const table = start(4)
    const state = table.doodle
    expect(state.turns).toBe(4)
    expect(new Set(state.chains.map(chain => chain.prompt)).size).toBe(4)
    for (const id of state.order)
      expect(chainForTurn(state, id, 0)!.starterId).toBe(id)
    for (let turn = 0; turn < state.turns; turn++) {
      const chains = state.order.map(id => chainForTurn(state, id, turn)!.id)
      expect(new Set(chains).size).toBe(4)
    }
    // Over the game every player draws on every chain exactly once.
    for (const id of state.order)
      expect(new Set(Array.from({ length: 4 }, (_, turn) => chainForTurn(state, id, turn)!.id)).size).toBe(4)
  })

  it('caps the turns at six with eight players', () => {
    expect(start(8).doodle.turns).toBe(6)
  })

  it('moves on when everyone has submitted, and every chain ends with a layer per turn', () => {
    const table = start(3)
    for (let turn = 0; turn < 3; turn++) {
      openDraw(table)
      expect(table.doodle).toMatchObject({ phase: 'draw', turn })
      drawTurn(table)
    }
    expect(table.doodle.phase).toBe('reveal')
    for (const chain of table.doodle.chains) {
      expect(chain.layers).toHaveLength(3)
      expect(new Set(chain.layers.map(layer => layer.playerId)).size).toBe(3)
    }
  })

  it('submits an empty layer at the deadline for anyone who sent nothing, and carries on', () => {
    const table = start(3)
    const idle = table.doodle.order[1]
    drawTurn(table, [idle])
    expect(table.doodle.turn).toBe(0)
    table.wait(config.doodle.turnMs + config.doodle.submitGraceMs)
    expect(table.doodle).toMatchObject({ turn: 1, phase: 'prompt' })
    const chain = table.doodle.chains.find(item => item.starterId === idle)!
    expect(chain.layers).toEqual([{ playerId: idle, strokes: [] }])
  })

  it('accepts the phones\' automatic submits just after the deadline', () => {
    const table = start(3)
    table.wait(config.doodle.turnMs - 1_000)
    table.now += 1_500
    drawTurn(table)
    expect(table.doodle.turn).toBe(1)
    expect(table.doodle.chains.every(chain => chain.layers[0].strokes.length === 1)).toBe(true)
  })

  it('refuses a drawing on someone else\'s chain, a second submit, and anything over the limits', () => {
    const table = start(3)
    const [first, second] = table.doodle.order
    const mine = chainForTurn(table.doodle, first)!.id
    const theirs = chainForTurn(table.doodle, second)!.id
    expect(() => table.send(first, { t: 'doodle.submit', chainId: theirs, strokes: line() })).toThrow(RoomError)
    const tooMany = Array.from({ length: config.doodle.maxStrokes + 1 }, () => line()[0])
    expect(() => table.send(first, { t: 'doodle.submit', chainId: mine, strokes: tooMany })).toThrow(/couldn't be sent/)
    expect(() => table.send(first, { t: 'doodle.submit', chainId: mine, strokes: [{ color: 0, width: 0, points: [5000, 5] }] })).toThrow(/couldn't be sent/)
    expect(() => table.send(first, { t: 'doodle.submit', chainId: mine, strokes: [{ color: 0, width: 0, points: [5, 5], svg: '<svg/>' }] })).toThrow(/couldn't be sent/)
    table.send(first, { t: 'doodle.submit', chainId: mine, strokes: line() })
    expect(() => table.send(first, { t: 'doodle.submit', chainId: mine, strokes: line() })).toThrow(RoomError)
  })

  const toVote = (players: number) => {
    const table = start(players)
    while (table.doodle.phase === 'draw' || table.doodle.phase === 'prompt')
      drawTurn(table)
    for (let index = 0; index < players; index++) {
      expect(table.doodle).toMatchObject({ phase: 'reveal', revealIndex: index })
      table.wait(config.doodle.revealMs)
    }
    expect(table.doodle.phase).toBe('vote')
    return table
  }

  it('shows each chain in turn, then runs three votes with the third named by the theme', () => {
    const table = toVote(3)
    expect(table.doodle.awards).toEqual(['Funniest', 'Best teamwork', 'Most Christmassy'])
    for (let award = 0; award < 3; award++) {
      expect(table.doodle.awardIndex).toBe(award)
      table.wait(config.doodle.voteMs)
    }
    expect(table.doodle.phase).toBe('results')
    expect(table.doodle.winners).toEqual([[], [], []])
  })

  it('stops anyone voting for the chain they started, and lets a vote change until Done', () => {
    const table = toVote(3)
    const [a, b, c] = table.doodle.order
    const chainOf = (id: string) => table.doodle.chains.find(chain => chain.starterId === id)!.id
    expect(() => table.send(a, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(a) })).toThrow(RoomError)
    expect(() => table.send(a, { t: 'doodle.vote', awardIndex: 1, chainId: chainOf(b) })).toThrow(RoomError)
    table.send(a, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(b) })
    table.send(a, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(c) })
    expect(table.doodle.votes[0][a]).toBe(chainOf(c))
    table.send(b, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(c) })
    table.send(c, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(b) })
    // Voting alone does not close it: everyone has to tap Done.
    expect(table.doodle).toMatchObject({ phase: 'vote', awardIndex: 0 })
    table.send(a, { t: 'doodle.done', awardIndex: 0 })
    // After Done the vote is fixed.
    expect(() => table.send(a, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(b) })).toThrow(RoomError)
    table.send(b, { t: 'doodle.done', awardIndex: 0 })
    table.send(c, { t: 'doodle.done', awardIndex: 0 })
    expect(table.doodle).toMatchObject({ phase: 'vote', awardIndex: 1 })
    expect(table.doodle.winners[0]).toEqual([chainOf(c)])
    expect(table.doodle.voteDone).toEqual([])
  })

  it('shares an award on a tie and does not wait for away players', () => {
    const table = toVote(4)
    const [a, b, c, d] = table.doodle.order
    const chainOf = (id: string) => table.doodle.chains.find(chain => chain.starterId === id)!.id
    table.apply({ t: 'gone', playerId: d })
    table.send(a, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(b) })
    table.send(b, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(a) })
    table.send(c, { t: 'doodle.vote', awardIndex: 0, chainId: chainOf(d) })
    for (const id of [a, b, c])
      table.send(id, { t: 'doodle.done', awardIndex: 0 })
    expect(table.doodle.awardIndex).toBe(1)
    expect(table.doodle.winners[0].sort()).toEqual([chainOf(a), chainOf(b), chainOf(d)].sort())
  })
})
