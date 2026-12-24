import type { Scoop } from '@ld/high-tide-core'
import { writeScoops } from '@ld/high-tide-core'
import { describe, expect, it } from 'vitest'
import { resultPlace } from '@/lib/places'
import { readPasted, readResultParams, writeCode } from '@/lib/results'

const SCOOPS: Scoop[] = [{ dig: false, x1: 160, y1: 392, x2: 230, y2: 392 }, { dig: true, x1: 100, y1: 300, x2: 150, y2: 340 }]
const result = { date: '2026-12-24', digging: writeScoops(SCOOPS), name: 'Priya' }

describe('a result sent as a code', () => {
  it('comes back the same out of the middle of a message', () => {
    expect(readPasted(`Two scoops. Beat that. Copy this: ${writeCode(result)}`)).toEqual(result)
  })

  it('ends where the chat put a full stop after it', () => {
    expect(readPasted(`Here: ${writeCode(result)}. Good luck`)).toEqual(result)
  })

  it.each(['Zoë', 'Mr. T', 'O’Brien', 'Sam (work)', '李', 'A.B.C'])('keeps the name %s', (name) => {
    expect(readPasted(writeCode({ ...result, name }))?.name).toBe(name)
  })

  it('carries a go with no digging at all', () => {
    expect(readPasted(writeCode({ ...result, digging: '' }))).toEqual({ ...result, digging: '' })
  })
})

describe('a result sent as a link', () => {
  const link = `https://hightide.example${resultPlace({ ...result, name: 'Mr. T & co' })}`

  it('is read from the address', () => {
    expect(readResultParams(new URL(link).searchParams)).toEqual({ ...result, name: 'Mr. T & co' })
  })

  it('is read from a message it was pasted with', () => {
    expect(readPasted(`Your turn ${link} x`)).toEqual({ ...result, name: 'Mr. T & co' })
  })

  it('is nothing when a part is missing', () => {
    expect(readResultParams(new URLSearchParams({ date: '2026-12-24', name: 'Sam' }))).toBeUndefined()
  })
})

it.each(['', 'hello', 'HT.nope', 'HT.2026-12-24.abc', 'HT.2026-12-24.abc.%E0%A4%A'])('finds nothing in %j', (text) => {
  expect(readPasted(text)).toBeUndefined()
})
