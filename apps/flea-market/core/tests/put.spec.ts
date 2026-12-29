import { describe, expect, it } from 'vitest'
import { put } from '../src/day/put'
import { board, thing } from './helpers'

describe('putting two together', () => {
  it('makes one milk jug out of two teacups, and leaves one empty space', () => {
    const stall = board('Teacup', 'Teacup')

    const after = put(stall, 0, 1, 7)

    expect(after).toEqual({ kind: 'made', board: [null, { ...thing('Milk jug'), id: 7 }] })
  })

  it('won’t make anything out of two silver services', () => {
    const stall = board('Silver service', 'Silver service')

    const after = put(stall, 0, 1, 7)

    expect(after.kind).toBe('moved')
    expect(after).toMatchObject({ board: [thing('Silver service'), thing('Silver service')] })
  })

  it('swaps two things that don’t match', () => {
    const after = put(board('Teacup', 'Candle'), 0, 1, 7)

    expect(after).toMatchObject({ kind: 'moved', board: [thing('Candle'), thing('Teacup')] })
  })

  it('moves a thing to an empty space', () => {
    const after = put(board('Teacup', null), 0, 1, 7)

    expect(after).toMatchObject({ kind: 'moved', board: [null, thing('Teacup')] })
  })

  it('does nothing with an empty space, the same space, or one that isn’t there', () => {
    const stall = board('Teacup', null)

    expect(put(stall, 1, 0, 7).kind).toBe('nothing')
    expect(put(stall, 0, 0, 7).kind).toBe('nothing')
    expect(put(stall, 0, 2, 7).kind).toBe('nothing')
  })
})
