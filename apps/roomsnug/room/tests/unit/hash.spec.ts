import { describe, expect, it } from 'vitest'
import { deviceHash, randomHex, randomSeed, sameSecret, textBytes } from '../../src/hash'

describe('the device hash', () => {
  it('is the SHA-256 of the salt and the id, as hex', async () => {
    // Worked out with `printf 'salt:device-0001' | shasum -a 256`.
    expect(await deviceHash('device-0001', 'salt')).toBe('420ee2076031cb4b94881aa09d4d9a892df644673a65338b4c34e99c24d2cbb0')
  })

  it('is the same every time for one device, and different for another device or another salt', async () => {
    const hash = await deviceHash('device-0001', 'salt')
    expect(await deviceHash('device-0001', 'salt')).toBe(hash)
    expect(await deviceHash('device-0002', 'salt')).not.toBe(hash)
    expect(await deviceHash('device-0001', 'other-salt')).not.toBe(hash)
  })

  it('never contains the device id', async () => {
    expect(await deviceHash('abcdef0123456789', 'salt')).not.toContain('abcdef0123456789')
  })
})

describe('random ids', () => {
  it('are 128 bits of hex and do not repeat', () => {
    const ids = new Set(Array.from({ length: 200 }, () => randomHex()))
    expect(ids.size).toBe(200)
    for (const id of ids)
      expect(id).toMatch(/^[0-9a-f]{32}$/)
  })

  it('make a 32-bit seed', () => {
    const seed = randomSeed()
    expect(Number.isInteger(seed)).toBe(true)
    expect(seed).toBeGreaterThanOrEqual(0)
    expect(seed).toBeLessThan(2 ** 32)
  })
})

describe('comparing secrets', () => {
  it('matches only the exact token', () => {
    expect(sameSecret('abc123', 'abc123')).toBe(true)
    expect(sameSecret('abc124', 'abc123')).toBe(false)
    expect(sameSecret('abc12', 'abc123')).toBe(false)
    expect(sameSecret('abc1234', 'abc123')).toBe(false)
    expect(sameSecret('', 'abc123')).toBe(false)
  })
})

describe('the size of a frame', () => {
  it('counts bytes, not characters', () => {
    expect(textBytes('abc', 100)).toBe(3)
    expect(textBytes('€€', 100)).toBe(6)
  })

  it('is over the limit when the text alone is longer than it', () => {
    expect(textBytes('x'.repeat(101), 100)).toBeGreaterThan(100)
    // 60 characters, 180 bytes: under the limit by length, over it by size.
    expect(textBytes('€'.repeat(60), 100)).toBe(180)
  })
})
