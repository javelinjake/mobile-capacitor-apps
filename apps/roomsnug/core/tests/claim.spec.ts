import type { Stroke } from '../src'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, RoomError, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG
const line: Stroke[] = [{ color: 1, width: 1, points: [10, 10, 100, 100] }]

function start(count: number) {
  const table = new Table(count)
  table.send(0, { t: 'host.start', game: 'claim' })
  table.wait(config.room.introMs + config.claim.evidenceMs)
  return table
}

/** The id of a player's drawing this round. */
const drawingOf = (table: Table, playerId: string) => table.claim.drawings.find(drawing => drawing.playerId === playerId)!.id

/** Everyone draws: the gallery opens as soon as the last one is in. */
function drawAll(table: Table, round = 0) {
  for (const id of table.claim.players)
    table.send(id, { t: 'claim.submit', round, strokes: line })
}

describe('the insurance claim', () => {
  it('shows the evidence, then keeps each drawing secret until the gallery', () => {
    const table = start(3)
    expect(table.claim.phase).toBe('draw')
    expect(viewFor(table.room, 'p1', config).game).toMatchObject({ evidence: table.claim.evidence })
    table.send(1, { t: 'claim.submit', round: 0, strokes: line })
    expect(viewFor(table.room, 'p2', config).game).toMatchObject({ drawings: [], submitted: ['p1'] })
    expect(() => table.send(1, { t: 'claim.submit', round: 0, strokes: line })).toThrow(RoomError)
    table.send(0, { t: 'claim.submit', round: 0, strokes: line })
    table.send(2, { t: 'claim.submit', round: 0, strokes: line })
    expect(table.claim.phase).toBe('gallery')
    expect(viewFor(table.room, 'p2', config).game).toMatchObject({ drawings: expect.arrayContaining([expect.objectContaining({ playerId: 'p1', strokes: line })]) })
  })

  it('refuses a drawing over its own limits', () => {
    const table = start(3)
    const huge = Array.from({ length: config.claim.drawing.maxStrokes + 1 }, () => line[0])
    expect(() => table.send(1, { t: 'claim.submit', round: 0, strokes: huge })).toThrow(RoomError)
  })

  it('waits briefly for late phones after the time is up, then leaves out anyone who drew nothing', () => {
    const table = start(3)
    table.send(1, { t: 'claim.submit', round: 0, strokes: line })
    table.wait(config.claim.drawMs)
    expect(table.claim.phase).toBe('draw')
    table.wait(config.claim.submitGraceMs)
    expect(table.claim.phase).toBe('gallery')
    expect(table.claim.drawings.map(drawing => drawing.playerId)).toEqual(['p1'])
  })

  it('takes one vote per award, never for your own, and scores votes and awards', () => {
    const table = start(4)
    drawAll(table)
    while (table.claim.phase === 'gallery')
      table.send(0, { t: 'host.next' })
    expect(table.claim.phase).toBe('vote')
    const p1 = drawingOf(table, 'p1')
    expect(() => table.send(1, { t: 'claim.vote', round: 0, awardIndex: 0, drawingId: p1 })).toThrow(RoomError)
    // Award one: three votes for p1. Award two: p2 and p3 level, so they share it.
    for (const id of [0, 2, 3]) {
      table.send(id, { t: 'claim.vote', round: 0, awardIndex: 0, drawingId: p1 })
      table.send(id, { t: 'claim.done', round: 0, awardIndex: 0 })
    }
    table.send(1, { t: 'claim.done', round: 0, awardIndex: 0 })
    expect(table.claim.awardIndex).toBe(1)
    table.send(1, { t: 'claim.vote', round: 0, awardIndex: 1, drawingId: drawingOf(table, 'p2') })
    table.send(0, { t: 'claim.vote', round: 0, awardIndex: 1, drawingId: drawingOf(table, 'p3') })
    table.wait(config.claim.voteMs)
    expect(table.claim.phase).toBe('roundup')
    const { votePoints, awardPoints } = config.claim
    expect(table.claim.roundup).toMatchObject({
      winners: [['p1'], expect.arrayContaining(['p2', 'p3'])],
      gained: { p0: 0, p1: 3 * votePoints + awardPoints, p2: votePoints + awardPoints, p3: votePoints + awardPoints },
    })
  })

  it('hides a reported drawing from the reporter at once, and plays every claim to the results', () => {
    const table = start(3)
    drawAll(table)
    const reported = drawingOf(table, 'p1')
    table.send(2, { t: 'report', targetPlayerId: 'p1', chainId: reported })
    const seen = viewFor(table.room, 'p2', config).game
    expect(seen?.kind === 'claim' && seen.drawings.find(drawing => drawing.id === reported)).toMatchObject({ hidden: true, strokes: [] })
    for (let round = 0; round < config.claim.rounds; round++) {
      if (round > 0) {
        table.wait(config.claim.evidenceMs)
        drawAll(table, round)
      }
      while (table.claim.phase === 'gallery')
        table.send(0, { t: 'host.next' })
      for (let award = 0; award < config.claim.awards.length; award++)
        table.wait(config.claim.voteMs)
      expect(table.claim.phase).toBe('roundup')
      table.wait(config.claim.roundupMs)
    }
    expect(table.claim.phase).toBe('results')
    expect(table.claim.evidenceIds[0]).not.toBe(table.claim.evidenceIds[1])
  })

  it('does not hide a player\'s drawing in the next game because one in the last was reported', () => {
    const table = start(3)
    drawAll(table)
    table.send(2, { t: 'report', targetPlayerId: 'p1', chainId: drawingOf(table, 'p1') })
    table.send(0, { t: 'host.end' })
    table.send(0, { t: 'host.start', game: 'claim' })
    table.wait(config.room.introMs + config.claim.evidenceMs)
    drawAll(table)
    const fresh = drawingOf(table, 'p1')
    const seen = viewFor(table.room, 'p2', config).game
    expect(seen?.kind === 'claim' && seen.drawings.find(drawing => drawing.id === fresh)).toMatchObject({ hidden: false, strokes: line })
    // And it can be reported in its own right.
    const effects = table.send(2, { t: 'report', targetPlayerId: 'p1', chainId: fresh })
    expect(effects.some(effect => effect.t === 'report')).toBe(true)
  })
})
