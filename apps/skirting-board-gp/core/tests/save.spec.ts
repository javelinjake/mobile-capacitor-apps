import type { GameSave } from '../src'
import { describe, expect, it } from 'vitest'
import { decodeSave, decodeSaveText, economyProblems, MAX_SAVE_BYTES, migrate, moveHouse, newSave, research, settle } from '../src'
import { balance, Harness } from './helpers'

const NOW = 1_800_000_000_000

function played(): GameSave {
  const day = new Harness()
  day.advance(86_400_000, 'away')
  const moved = moveHouse(day.state, balance, 0)
  if (!moved.ok)
    throw new Error('expected a move')
  const researched = research(moved.state, balance, 'draft')
  if (!researched.ok)
    throw new Error('expected research')
  const economy = settle(researched.state, balance, 600_000).state
  return { ...newSave(balance, NOW), economy, pendingSummary: { awayMs: 600_000, laps: 10, credits: 40, gates: ['duel'] }, seen: ['intro'] }
}

describe('save', () => {
  it('reads back a new save and a played one', () => {
    for (const save of [newSave(balance, NOW), played()]) {
      const text = JSON.stringify(save)
      expect(decodeSaveText(text, balance)).toEqual({ ok: true, save, migrated: false })
    }
  })

  it('reports a save from a newer build as future, never as empty', () => {
    expect(decodeSave({ ...newSave(balance, NOW), schema: 9 }, balance)).toEqual({ ok: false, reason: 'future', schema: 9 })
  })

  it('refuses anything that is not a whole, consistent save', () => {
    const good = played()
    const broken: [string, unknown][] = [
      ['not JSON', 'nope'],
      ['no format', { ...good, schema: undefined }],
      ['unknown key', { ...good, extra: true }],
      ['fraction', { ...good, settledUtcMs: 1.5 }],
      ['negative credits', { ...good, economy: { ...good.economy, run: { ...good.economy.run, coins: -1 } } }],
      ['credits beyond earned', { ...good, economy: { ...good.economy, run: { ...good.economy.run, coins: good.economy.run.gross + 1 } } }],
      ['blueprints from nowhere', { ...good, economy: { ...good.economy, bank: good.economy.bank + 1 } }],
      ['level past cap', { ...good, economy: { ...good.economy, run: { ...good.economy.run, level: { motor: 21, sponsor: 0, track: 0 } } } }],
      ['laps that do not add up', { ...good, economy: { ...good.economy, run: { ...good.economy.run, laps: good.economy.run.laps + 1 } } }],
      ['missing car', { ...good, economy: { ...good.economy, run: { ...good.economy.run, phase: good.economy.run.phase.slice(1), slotLaps: good.economy.run.slotLaps.slice(1) } } }],
      ['car past the line', { ...good, economy: { ...good.economy, run: { ...good.economy.run, phase: [3_600_000, ...good.economy.run.phase.slice(1)] } } }],
      ['other balance', { ...good, balanceVersion: 2 }],
    ]
    for (const [label, raw] of broken) {
      const result = typeof raw === 'string' ? decodeSaveText(raw, balance) : decodeSave(raw, balance)
      expect(result.ok, label).toBe(false)
    }
  })

  it('refuses a gate that was passed but not opened', () => {
    const save = newSave(balance, NOW)
    const economy = { ...save.economy, run: { ...save.economy.run, laps: 2, slotLaps: [2] }, lifetime: { laps: 2, credits: 0 } }
    expect(economyProblems(economy, balance)).toContain('gate passed but not opened')
  })

  it('refuses text that is too large before parsing it', () => {
    expect(decodeSaveText(' '.repeat(MAX_SAVE_BYTES + 1), balance)).toEqual({ ok: false, reason: 'invalid', problems: ['too large'] })
  })

  it('runs a save through each format step in order', () => {
    const chain = {
      1: (save: Record<string, unknown>) => ({ ...save, schema: 2, a: true }),
      2: (save: Record<string, unknown>) => ({ ...save, schema: 3, b: save.a }),
    }
    expect(migrate({ schema: 1 }, chain, 3)).toEqual({ ok: true, value: { schema: 3, a: true, b: true }, migrated: true })
    expect(migrate({ schema: 3 }, chain, 3)).toEqual({ ok: true, value: { schema: 3 }, migrated: false })
    expect(migrate({ schema: 1 }, { 2: chain[2] }, 3)).toMatchObject({ ok: false, reason: 'invalid' })
    expect(migrate([], chain, 3)).toMatchObject({ ok: false, reason: 'invalid' })
  })
})
