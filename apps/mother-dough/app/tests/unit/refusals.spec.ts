import { ApiError } from '@ld/api-client'
import { describe, expect, it } from 'vitest'
import { refusalOf, sayRefusal } from '@/lib/family/refusals'

const refused = (status: number, code?: string) => new ApiError(status, 'no', code ? { errors: [{ message: code, data: { code } }] } : null)

describe('why not', () => {
  it('reads the reason the server gave', () => {
    expect(refusalOf(refused(409, 'already-opened'))).toBe('already-opened')
    expect(sayRefusal(refused(409, 'already-opened'))).toBe('Somebody’s already taken him home.')
  })

  it('doesn’t make one up', () => {
    expect(refusalOf(refused(500))).toBeNull()
    expect(refusalOf(refused(400, 'something-new'))).toBeNull()
    expect(refusalOf(new TypeError('Failed to fetch'))).toBeNull()
  })

  it('puts the rest down to the signal, or to going too fast', () => {
    expect(sayRefusal(new TypeError('Failed to fetch'))).toMatch(/signal/)
    expect(sayRefusal(refused(429))).toMatch(/a few minutes/)
  })
})
