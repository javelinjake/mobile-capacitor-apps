import { describe, expect, it } from 'vitest'
import { BALANCE, decodeSave, newSave, SAVE_SCHEMA } from '../src'
import { MINUTE, play } from './helpers'

const NOW = Date.UTC(2027, 0, 2, 12)
const stored = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown

describe('the save', () => {
  it('comes back as it went in', () => {
    const save = newSave(BALANCE, NOW)
    const played = { ...save, dig: play(save.dig, 5 * MINUTE, 3), told: ['hello'] }
    expect(decodeSave(stored(played), BALANCE)).toEqual({ ok: true, save: played })
  })

  it('never touches one from a newer build', () => {
    expect(decodeSave({ schema: SAVE_SCHEMA + 1, anything: true }, BALANCE)).toEqual({ ok: false, reason: 'future' })
  })

  it('turns down nonsense', () => {
    const save = newSave(BALANCE, NOW)
    const broken = [
      null,
      {},
      { ...save, extra: 1 },
      { ...save, dig: { ...save.dig, money: -5 } },
      { ...save, dig: { ...save.dig, course: 1e6, deepest: 1e6 } },
      { ...save, dig: { ...save.dig, knowHow: 5 } },
      { ...save, dig: { ...save.dig, shelf: { unicorn: 1 } } },
      { ...save, dig: { ...save.dig, kit: ['gloves', 'gloves'] } },
    ]
    for (const raw of broken)
      expect(decodeSave(stored(raw), BALANCE), JSON.stringify(raw)).toMatchObject({ ok: false, reason: 'invalid' })
  })
})
