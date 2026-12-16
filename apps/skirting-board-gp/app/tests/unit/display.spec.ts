import type { EconomyState } from '@ld/skirting-board-gp-core'
import { DEFAULT_BALANCE as BALANCE, carRate, newSave } from '@ld/skirting-board-gp-core'
import { describe, expect, it } from 'vitest'
import { currentLayout, formatDuration, formatGap, formatLapTime, nextGate, nextLapMs, placeholderSign, roman, towerRows } from '@/lib/game/display'

const START = Date.UTC(2026, 11, 16, 9)
const LAP = BALANCE.lapWork

function state(run: Partial<EconomyState['run']> = {}): EconomyState {
  const fresh = newSave(BALANCE, START).economy
  return { ...fresh, run: { ...fresh.run, ...run } }
}

function rates(economy: EconomyState) {
  return economy.run.phase.map((_, slot) => carRate(economy, BALANCE, slot))
}

describe('display', () => {
  it('writes levels and times the way the timing screens do', () => {
    expect([0, 1, 4, 9, 12, 20].map(roman)).toEqual(['0', 'I', 'IV', 'IX', 'XII', 'XX'])
    expect(formatLapTime(12_000)).toBe('12.000')
    expect(formatLapTime(LAP / 315)).toBe('11.429')
    expect(formatLapTime(87_348)).toBe('1:27.348')
    expect(formatGap(612, 12_000)).toBe('+0.612')
    expect(formatGap(36_000, 12_000)).toBe('+3L')
    expect(formatGap(12_000 * 1500, 12_000)).toBe('+1.50kL')
    expect([45_000, 12 * 60_000, (2 * 60 + 14) * 60_000, 3 * 3_600_000].map(formatDuration)).toEqual(['45 s', '12 min', '2 h 14 min', '3 h'])
  })

  it('names the next room and its target, and nothing once the house is done', () => {
    expect(nextGate(state(), BALANCE)).toEqual({ id: 'duel', label: 'A rival car', target: 2, built: true })
    expect(nextGate(state({ stage: 3, laps: 60 }), BALANCE)).toMatchObject({ id: 'study', target: 100, built: false })
    expect(nextGate(state({ stage: BALANCE.gates.length - 1 }), BALANCE)).toBeNull()
  })

  it('signs the next room this build does not draw, on the hallway only', () => {
    expect(currentLayout(state(), BALANCE)).toBe('bedroom')
    expect(placeholderSign(state(), BALANCE)).toBeNull()
    expect(currentLayout(state({ stage: 3 }), BALANCE)).toBe('hallway')
    expect(placeholderSign(state({ stage: 3 }), BALANCE)).toBe('STUDY · 100 LAPS')
    expect(placeholderSign(state({ stage: BALANCE.gates.length - 1 }), BALANCE)).toBe('MORE ROOMS · NEXT BUILD')
  })

  it('orders the tower by distance and gives each gap at the pace of the car behind', () => {
    // #04 is a lap and a half round; #17 (a Cruiser, 200 a millisecond) half a lap; #23 still in the pits.
    const economy = state({ phase: [LAP / 2, LAP / 2, -170_000], slotLaps: [1, 0, 0] })
    const rows = towerRows(economy, BALANCE, rates(economy))
    expect(rows.map(row => [row.number, row.position, row.inPits])).toEqual([['04', 1, false], ['17', 2, false], ['23', 3, true]])
    expect(rows[0]!.gapMs).toBeNull()
    expect(rows[1]!.gapMs).toBe(LAP / 200)
    expect(rows[1]!.lapMs).toBe(LAP / 200)
  })

  it('counts down to the next payout from whichever car crosses first', () => {
    const fresh = state()
    expect(nextLapMs(fresh, BALANCE, rates(fresh))).toBe(12_000)
    const two = state({ phase: [LAP - 300, -170_000] })
    expect(nextLapMs(two, BALANCE, rates(two))).toBe(1)
  })
})
