import type { EconomyState } from '@ld/skirting-board-gp-core'
import { DEFAULT_BALANCE as BALANCE, newSave, UPGRADE_IDS } from '@ld/skirting-board-gp-core'
import { describe, expect, it } from 'vitest'
import { effectOf, formatDuration, fullLabel, milestoneLabel, trackPerks } from '@/lib/game/display'

function state(patch: Partial<EconomyState> = {}): EconomyState {
  return { ...newSave(BALANCE, Date.UTC(2026, 11, 16, 9)).economy, ...patch }
}

const level = { motor: 0, tap: 0, car: 0, sponsor: 0 }

describe('display', () => {
  it('writes time away plainly', () => {
    expect([45_000, 12 * 60_000, (2 * 60 + 14) * 60_000, 3 * 3_600_000].map(formatDuration)).toEqual(['45 s', '12 min', '2 h 14 min', '3 h'])
  })

  it('says what the next level of each upgrade changes, now and after', () => {
    const fresh = state()
    expect(UPGRADE_IDS.map(id => effectOf(fresh, BALANCE, id))).toEqual([
      'Lap 8.00 → 7.55 s',
      'Tap 1 → 2',
      '#17 joins the race',
      'Lap pays 10 → 14',
    ])
  })

  it('shows a doubling in the effect and flags it one level before', () => {
    expect(milestoneLabel(BALANCE, 'tap', 0)).toEqual({ text: '×2 at 10', next: false })
    expect(milestoneLabel(BALANCE, 'tap', 9)).toEqual({ text: '×2 next', next: true })
    expect(effectOf(state({ level: { ...level, tap: 9 } }), BALANCE, 'tap')).toBe('Tap 10 → 22')
    expect(milestoneLabel(BALANCE, 'motor', 9)).toBeNull()
    expect(milestoneLabel(BALANCE, 'tap', 80)).toEqual({ text: '×2 at 90', next: false })
    expect(milestoneLabel(BALANCE, 'tap', 90)).toBeNull()
  })

  it('tells a full track from an upgrade that is finished', () => {
    const full = state({ level: { ...level, car: 2 }, phase: [0, 0, 0] })
    expect(fullLabel(full, BALANCE, 'car')).toBe('Track full: 3 cars')
    expect(fullLabel(full, BALANCE, 'motor')).toBe('Fully upgraded')
  })

  it('says what a track brings over the one in use', () => {
    expect(trackPerks(state(), BALANCE, BALANCE.tracks[1]!)).toBe('Pay ×2  ·  6 cars  ·  A crew taps for you')
    expect(trackPerks(state({ track: 1 }), BALANCE, BALANCE.tracks[2]!)).toBe('Pay ×2  ·  10 cars  ·  2 crew taps a second')
    const landing = BALANCE.tracks.findIndex(track => track.id === 'landing')
    expect(trackPerks(state({ track: landing - 1 }), BALANCE, BALANCE.tracks[landing]!)).toContain('3 new races')
  })
})
