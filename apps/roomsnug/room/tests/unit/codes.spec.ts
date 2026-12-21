import type { Rng } from '@ld/utils/random/rng'
import { DEFAULT_CONFIG, isRoomCode } from '@ld/roomsnug-core'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { claimCode, isUnfortunate } from '../../src/codes'
import { SERVER } from '../../src/config'

const { alphabet, length } = DEFAULT_CONFIG.codes

/** A generator that spells out the given codes in turn, so a test can say exactly which codes come up. */
function spelling(...codes: string[]): Rng {
  const letters = codes.join('')
  let at = 0
  return { ...createRng(1), int: () => alphabet.indexOf(letters[at++ % letters.length]) }
}

function claim(input: { rng: Rng, taken?: string[], maxTries?: number, asked?: string[] }) {
  return claimCode({
    rng: input.rng,
    config: DEFAULT_CONFIG,
    blocklist: SERVER.codes.blocklist,
    maxTries: input.maxTries ?? SERVER.codes.maxTries,
    claim: async (code) => {
      input.asked?.push(code)
      return !input.taken?.includes(code)
    },
  })
}

describe('room codes', () => {
  it('makes a code of five consonants', async () => {
    const code = await claim({ rng: createRng(42) })
    expect(code).not.toBeNull()
    expect(isRoomCode(code!, DEFAULT_CONFIG)).toBe(true)
  })

  it('tries again when the code is taken, and never asks for the same room twice in a row', async () => {
    const asked: string[] = []
    const code = await claim({ rng: spelling('BKTRM', 'GHJLP', 'QRVWX'), taken: ['BKTRM', 'GHJLP'], asked })
    expect(code).toBe('QRVWX')
    expect(asked).toEqual(['BKTRM', 'GHJLP', 'QRVWX'])
  })

  it('skips an unfortunate code without ever claiming it', async () => {
    const asked: string[] = []
    const code = await claim({ rng: spelling('BFCKM', 'XKKKX', 'GHJLP'), asked })
    expect(code).toBe('GHJLP')
    expect(asked).toEqual(['GHJLP'])
  })

  it('gives up after the allowed number of tries', async () => {
    const asked: string[] = []
    const code = await claim({ rng: spelling('BKTRM'), taken: ['BKTRM'], maxTries: 4, asked })
    expect(code).toBeNull()
    expect(asked).toHaveLength(4)
  })

  it('spots a blocked run anywhere in a code', () => {
    expect(isUnfortunate('FCKBB', SERVER.codes.blocklist)).toBe(true)
    expect(isUnfortunate('BBFCK', SERVER.codes.blocklist)).toBe(true)
    expect(isUnfortunate('BKTRM', SERVER.codes.blocklist)).toBe(false)
  })

  it('has a blocklist that can match: letters from the code alphabet, no longer than a code, none listed twice', () => {
    for (const run of SERVER.codes.blocklist) {
      expect([...run].every(letter => alphabet.includes(letter)), run).toBe(true)
      expect(run.length, run).toBeLessThanOrEqual(length)
      expect(run.length, run).toBeGreaterThanOrEqual(2)
    }
    expect(new Set(SERVER.codes.blocklist).size).toBe(SERVER.codes.blocklist.length)
  })

  it('leaves nearly every code usable', () => {
    const rng = createRng(7)
    let blocked = 0
    for (let index = 0; index < 20_000; index++) {
      let code = ''
      for (let letter = 0; letter < length; letter++)
        code += alphabet[rng.int(0, alphabet.length - 1)]
      if (isUnfortunate(code, SERVER.codes.blocklist))
        blocked++
    }
    expect(blocked / 20_000).toBeLessThan(0.05)
  })
})
