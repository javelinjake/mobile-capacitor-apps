import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, distractorsFor, RoomError, tapPoints, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG

function start(players: number) {
  const table = new Table(players)
  table.send(0, { t: 'host.start', game: 'wait' })
  table.wait(config.room.introMs)
  return table
}

/** Moves to the moment the clock starts. */
function toStart(table: Table) {
  table.wait(table.waiting.deadlineAt - table.now)
  expect(table.waiting.phase).toBe('count')
  table.wait(table.waiting.startAt - table.now)
}

function tap(table: Table, player: number, afterMs: number) {
  table.wait(table.waiting.startAt + afterMs - table.now)
  table.send(player, { t: 'wait.tap', round: table.waiting.round, elapsedMs: afterMs })
}

describe('wait for it', () => {
  it('scores 100 on the dot and nothing from 5 seconds out', () => {
    expect([0, 500, -1_000, 2_500, 5_000, -7_000].map(miss => tapPoints(miss, config))).toEqual([100, 90, 80, 50, 0, 0])
  })

  it('starts on a round number, then picks targets to a tenth of a second', () => {
    const table = start(2)
    expect(table.waiting).toMatchObject({ phase: 'brief', round: 0, targetMs: config.wait.firstTargetMs })
    toStart(table)
    table.wait(config.wait.firstTargetMs + config.wait.zeroAtMs)
    table.wait(config.wait.revealMs)
    const { targetMs } = table.waiting
    expect(targetMs % config.wait.targetStepMs).toBe(0)
    expect(targetMs).toBeGreaterThanOrEqual(config.wait.minTargetMs)
    expect(targetMs).toBeLessThanOrEqual(config.wait.maxTargetMs)
  })

  it('takes one tap each, keeps it secret, and ends the count once everyone has tapped', () => {
    const table = start(3)
    toStart(table)
    tap(table, 0, 9_400)
    table.send(0, { t: 'wait.tap', round: table.waiting.round, elapsedMs: 9_400 })
    expect(table.waiting.taps.p0).toBe(9_400)
    expect(viewFor(table.room, 'p1', config).game).toMatchObject({ yourTap: null, reveal: null })
    expect(JSON.stringify(viewFor(table.room, 'p1', config).game)).not.toContain('9400')
    tap(table, 1, 10_000)
    tap(table, 2, 11_000)
    expect(table.waiting.phase).toBe('reveal')
    expect(table.waiting.reveal!.gained).toEqual({ p0: 88, p1: 100, p2: 80 })
  })

  it('believes the phone\'s timing only a little earlier than the tap arrived, so a late tap cannot claim the target', () => {
    const table = start(3)
    toStart(table)
    // Arrives 1.5 seconds after the target, claiming to be dead on: the server's own time counts.
    table.wait(table.waiting.startAt + 11_500 - table.now)
    table.send(0, { t: 'wait.tap', round: 0, elapsedMs: 10_000 })
    expect(table.waiting.taps.p0).toBe(11_500)
    // A fair gap for the tap to travel is believed.
    table.wait(200)
    table.send(1, { t: 'wait.tap', round: 0, elapsedMs: 11_500 })
    expect(table.waiting.taps.p1).toBe(11_500)
  })

  it('refuses a tap before the clock starts', () => {
    const table = start(2)
    table.wait(table.waiting.deadlineAt - table.now)
    expect(table.now).toBeLessThan(table.waiting.startAt)
    expect(() => table.send(0, { t: 'wait.tap', round: 0, elapsedMs: 0 })).toThrow(RoomError)
  })

  it('hands out distractions from the third round, two in a big room, and lets each player have a go', () => {
    expect([0, 1, 2].map(round => distractorsFor(round, 4, config))).toEqual([0, 0, 1])
    expect(distractorsFor(2, 2, config)).toBe(0)
    expect(distractorsFor(3, 6, config)).toBe(2)

    const table = start(3)
    const seen: string[] = []
    for (let round = 0; round < config.wait.rounds; round++) {
      if (round >= config.wait.distractFromRound) {
        const [distractor] = table.waiting.distractors
        seen.push(distractor)
        expect(viewFor(table.room, distractor, config).game).toMatchObject({ yourCard: { text: expect.any(String) } })
        const other = table.waiting.players.find(id => id !== distractor)!
        expect(viewFor(table.room, other, config).game).toMatchObject({ yourCard: null, distractors: [distractor] })
        // A distractor does not tap.
        toStart(table)
        expect(() => table.send(distractor, { t: 'wait.tap', round, elapsedMs: 1_000 })).toThrow(RoomError)
      }
      while (table.waiting.phase !== 'reveal')
        table.wait(table.waiting.deadlineAt - table.now)
      table.wait(config.wait.revealMs)
    }
    expect(new Set(seen).size).toBe(3)
    expect(table.waiting.phase).toBe('results')
  })

  it('pays a distractor for how far out the tappers were', () => {
    const table = start(3)
    for (let round = 0; round < config.wait.distractFromRound; round++) {
      table.wait(table.waiting.deadlineAt - table.now)
      table.wait(table.waiting.deadlineAt - table.now)
      table.wait(config.wait.revealMs)
    }
    const [distractor] = table.waiting.distractors
    const [a, b] = table.waiting.players.filter(id => id !== distractor).map(id => Number(id.slice(1)))
    toStart(table)
    const target = table.waiting.targetMs
    tap(table, a, target - 1_000)
    tap(table, b, target + 3_000)
    expect(table.waiting.reveal!.gained).toEqual({ [`p${a}`]: 80, [`p${b}`]: 40, [distractor]: 40 })
  })

  it('does not pay a distractor for a tapper who had gone away', () => {
    const table = start(4)
    for (let round = 0; round < config.wait.distractFromRound; round++) {
      table.wait(table.waiting.deadlineAt - table.now)
      table.wait(table.waiting.deadlineAt - table.now)
      table.wait(config.wait.revealMs)
    }
    const [distractor] = table.waiting.distractors
    const [a, b, away] = table.waiting.players.filter(id => id !== distractor).map(id => Number(id.slice(1)))
    toStart(table)
    table.apply({ t: 'gone', playerId: `p${away}` })
    const target = table.waiting.targetMs
    tap(table, a, target - 1_000)
    tap(table, b, target + 3_000)
    expect(table.waiting.reveal!.gained).toEqual({ [`p${a}`]: 80, [`p${b}`]: 40, [`p${away}`]: 0, [distractor]: 40 })
  })

  it('still pays a distractor for a tapper who was here and never tapped', () => {
    const table = start(4)
    for (let round = 0; round < config.wait.distractFromRound; round++) {
      table.wait(table.waiting.deadlineAt - table.now)
      table.wait(table.waiting.deadlineAt - table.now)
      table.wait(config.wait.revealMs)
    }
    const [distractor] = table.waiting.distractors
    const [a, b] = table.waiting.players.filter(id => id !== distractor).map(id => Number(id.slice(1)))
    toStart(table)
    const target = table.waiting.targetMs
    tap(table, a, target - 1_000)
    tap(table, b, target + 3_000)
    table.wait(table.waiting.deadlineAt - table.now)
    // Out by 1, 3 and (never tapping) 5 seconds: 3 on average, three fifths of the way to nothing.
    expect(table.waiting.reveal!.gained[distractor]).toBe(60)
  })

  it('starts the round again from its brief after a pause', () => {
    const table = start(2)
    toStart(table)
    tap(table, 0, 3_000)
    table.send(0, { t: 'host.pause' })
    table.wait(60_000)
    table.send(0, { t: 'host.resume' })
    expect(table.waiting).toMatchObject({ phase: 'brief', taps: {} })
  })
})
