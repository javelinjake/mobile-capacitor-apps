import type { EconomyState, GameSave } from '../src'
import { describe, expect, it } from 'vitest'
import { play } from '../scripts/pacing'
import { seasonWon } from '../scripts/tour'
import { DEFAULT_BALANCE as balance, creditsPerMs, decodeSave, decodeSaveText, MAX_SAVE_BYTES, migrate, moveOn, newSave } from '../src'

const NOW = 1_800_000_000_000

function played(): GameSave {
  return { ...newSave(balance, NOW), economy: play(5, 12).state, pendingSummary: { awayMs: 600_000, laps: 10, credits: 40 } }
}

describe('save', () => {
  it('reads back a new save and a played one', () => {
    for (const save of [newSave(balance, NOW), played()])
      expect(decodeSaveText(JSON.stringify(save), balance)).toEqual({ ok: true, save, migrated: false })
  })

  it('reports a save from a newer build as future, never as empty', () => {
    expect(decodeSave({ ...newSave(balance, NOW), schema: 9 }, balance)).toEqual({ ok: false, reason: 'future', schema: 9 })
  })

  it('starts a save from the first playtest build afresh, to begin now', () => {
    const first = { schema: 1, balanceVersion: 1, settledUtcMs: NOW, economy: { schema: 1, moves: 0 }, pendingSummary: null, seen: ['first-caption'] }
    const read = decodeSave(first, balance)
    expect(read).toMatchObject({ ok: true, migrated: true, save: { settledUtcMs: 0, economy: { coins: 0, laps: 0, track: 0 } } })
  })

  it('carries a player on from the format before the season, with everything they had', () => {
    const { economy } = played()
    const { medals: _medals, plans: _plans, races: _races, blueprints: _blueprints, moves: _moves, crewShare: _crewShare, look: _look, tour: _tour, ...before } = economy
    const old = { schema: 2, balanceVersion: 2, settledUtcMs: NOW, economy: before, pendingSummary: null }
    const read = decodeSave(old, balance)
    if (!read.ok)
      throw new Error(JSON.stringify(read))
    expect(read.migrated).toBe(true)
    expect(read.save.settledUtcMs).toBe(NOW)
    expect(read.save.economy).toMatchObject(before)
    expect(read.save.economy).toMatchObject({ medals: {}, plans: {}, races: 0, blueprints: 0, moves: 0, crewShare: 0, tour: { house: 0 } })
    expect(creditsPerMs(read.save.economy, balance)).toBe(creditsPerMs(economy, balance))
  })

  it('carries a finished season on from the format before the tour, ready to go on it', () => {
    const { tour: _tour, ...before } = seasonWon(7)
    const { yearsSeen: _yearsSeen, ...season } = newSave(balance, NOW)
    const read = decodeSave({ ...season, schema: 3, economy: before, seasonSeen: true }, balance)
    if (!read.ok)
      throw new Error(JSON.stringify(read))
    expect(read.save).toMatchObject({ seasonSeen: true, yearsSeen: 0 })
    expect(read.save.economy).toMatchObject(before)
    expect(moveOn(read.save.economy, 0)).toMatchObject({ ok: true, state: { tour: { house: 1 } } })
  })

  it('reads back a season with medals, plans and a move', () => {
    const economy: EconomyState = { ...played().economy, laps: 30_000, medals: { 'bedroom-1': 3, 'study-2': 1 }, plans: { 'study-2': { setup: 'range', option: 'short-way' } }, races: 9, blueprints: 2, moves: 1, crewShare: 10 }
    const save = { ...newSave(balance, NOW), economy: { ...economy, turbo: { charge: 0, leftMs: 0 } }, seasonSeen: true }
    expect(decodeSaveText(JSON.stringify(save), balance)).toEqual({ ok: true, save, migrated: false })
  })

  it('refuses anything that is not a whole, consistent save', () => {
    const good = played()
    const economy = (patch: Partial<EconomyState>) => ({ ...good, economy: { ...good.economy, ...patch } })
    const broken: [string, unknown][] = [
      ['not JSON', 'nope'],
      ['no format', { ...good, schema: undefined }],
      ['unknown key', { ...good, extra: true }],
      ['fraction', { ...good, settledUtcMs: 1.5 }],
      ['negative coins', economy({ coins: -1 })],
      ['coins beyond earned', economy({ coins: good.economy.gross + 1 })],
      ['level past cap', economy({ level: { ...good.economy.level, motor: 41 } })],
      ['missing car', economy({ phase: good.economy.phase.slice(1) })],
      ['cars the circuit cannot hold', economy({ track: 0 })],
      ['unknown circuit', economy({ track: 15 })],
      ['a race that does not exist', economy({ medals: { 'bedroom-4': 3 } as never })],
      ['a medal that does not exist', economy({ medals: { 'bedroom-1': 4 } as never })],
      ['blueprints nobody earned', economy({ blueprints: 40 })],
      ['a crew share that is not offered', economy({ crewShare: 90 })],
      ['car past the line', economy({ phase: [3_600_000, ...good.economy.phase.slice(1)] })],
      ['turbo overfull', economy({ turbo: { charge: 40, leftMs: 0 } })],
      ['battery long gone', economy({ battery: { serial: 0, at: 0 } })],
      ['a race on tour before the tour', economy({ medals: { 'tour-1-1': 3 } })],
      ['a house on tour nobody won the way to', economy({ tour: { ...good.economy.tour, house: 1 } })],
      ['a race part nobody won', economy({ tour: { ...good.economy.tour, fitted: ['wide-tyres'] } })],
      ['other balance', { ...good, balanceVersion: 1 }],
    ]
    for (const [label, raw] of broken) {
      const result = typeof raw === 'string' ? decodeSaveText(raw, balance) : decodeSave(raw, balance)
      expect(result.ok, label).toBe(false)
    }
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
