import type { SentResult } from '@ld/two-point-two-core'
import { newSave } from '@ld/two-point-two-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addedWords, takeResult } from '@/lib/mates'
import { resultPlace } from '@/lib/places'
import { readPasted, readResultParams, writeCode } from '@/lib/results'
import { game } from '@/lib/save/game'

vi.mock('@/lib/clock', async original => ({ ...await original<typeof import('@/lib/clock')>(), today: () => '2026-12-26' }))

const PRIYA: SentResult = { name: 'Priya', date: '2026-12-24', hands: 'three', time: 2231 }
const TOM: SentResult = { name: 'Tom', date: '2026-12-24', hands: 'one' }

describe('a result on its way to somebody', () => {
  it.each([PRIYA, TOM, { ...PRIYA, name: 'Zoë (the 2nd)' }, { ...PRIYA, name: 'A.B. *~!' }, { ...PRIYA, name: '小明' }])('comes back the same from a code in a message', (result) => {
    expect(readPasted(`Thursday’s stop on Two Point Two: 2.231. Beat that. Copy this message and paste it in the game: ${writeCode(result)}\nSent from my phone`)).toEqual(result)
  })

  it('comes back the same from a link', () => {
    for (const result of [PRIYA, TOM]) {
      expect(readResultParams(new URL(resultPlace(result), 'https://game.test').searchParams)).toEqual(result)
      expect(readPasted(`Beat that. https://game.test${resultPlace(result)}`)).toEqual(result)
    }
  })

  it.each(['', 'nice one', 'TP.2026-12-24.three.fast.Priya', 'TP.2026-12-24.four.2231.Priya', 'https://game.test/result?date=2026-12-24&time=2231'])('is not found in “%s”', (text) => {
    expect(readPasted(text)).toBeUndefined()
  })
})

describe('a mate’s result', () => {
  beforeEach(async () => {
    await game.load()
    game.change(() => newSave())
  })

  it('goes in the table once', () => {
    expect(takeResult(PRIYA)).toBe('added')
    expect(game.getView().save.mates['2026-12-24']).toEqual([{ name: 'Priya', hands: 'three', time: 2231 }])
    expect(takeResult({ ...PRIYA, time: 1900 })).toBe('known')
    expect(game.getView().save.mates['2026-12-24']).toHaveLength(1)
  })

  it('goes in the other table if they played it the other way', () => {
    expect(takeResult(TOM)).toBe('other-table')
  })

  it('is kept for later if their midnight came first', () => {
    expect(takeResult({ ...PRIYA, date: '2026-12-27' })).toBe('tomorrow')
  })

  it('is turned away if nobody could have done it, or there is nothing there', () => {
    expect(takeResult({ ...PRIYA, time: 12 })).toBe('broken')
    expect(takeResult(undefined)).toBe('broken')
    expect(addedWords('broken')).toContain('Copy the whole message')
  })

  it('is left out if it is your own coming back', () => {
    game.change(save => ({ ...save, name: 'Priya', dailies: { '2026-12-24': { made: 1, hands: 'three' } } }))
    expect(takeResult(PRIYA)).toBe('yours')
  })
})
