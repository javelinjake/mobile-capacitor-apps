import { describe, expect, it } from 'vitest'
import { clientAddress } from '../../src/rate-limit'

const from = (headers: Record<string, string>) => clientAddress({ headers: new Headers(headers) })

describe('clientAddress', () => {
  it('takes the address the platform set', () => {
    expect(from({ 'x-real-ip': '203.0.113.7' })).toBe('203.0.113.7')
    expect(from({ 'x-forwarded-for': '198.51.100.2, 10.0.0.1' })).toBe('198.51.100.2')
    expect(from({ 'x-real-ip': '203.0.113.7', 'x-forwarded-for': '198.51.100.2' })).toBe('203.0.113.7')
  })

  it('shares one key when there is no address, and never grows past a short key', () => {
    expect(from({})).toBe('unknown')
    expect(from({ 'x-forwarded-for': 'x'.repeat(500) })).toHaveLength(64)
  })
})
