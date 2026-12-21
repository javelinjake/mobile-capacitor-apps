import { ApiError } from '@ld/api-client'
import { GameRuleError } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { MockRuleError } from '@/features/game/api/mock-store'
import { refusalCode, refused } from '@/features/game/lib/refused'

describe('the rule that refused a request', () => {
  it('reads the code from the mock\'s rule error and from the api\'s answer', () => {
    expect(refusalCode(new GameRuleError('crew-code', 'That invite code does not open a crew.'))).toBe('crew-code')
    const body = { errors: [{ message: 'That invite code does not open a crew.', data: { code: 'crew-code' } }] }
    expect(refusalCode(new ApiError(400, 'That invite code does not open a crew.', body))).toBe('crew-code')
    expect(refusalCode(new MockRuleError('That pack has changed.', 400, 'pack-changed'))).toBe('pack-changed')
    expect(refused(new MockRuleError('Enter this week\'s cup first.'))).toBe(true)
  })

  it('has none when the phone is offline or the server failed, so an invite is not called expired then', () => {
    expect(refusalCode(new TypeError('Failed to fetch'))).toBeNull()
    expect(refusalCode(new ApiError(500, 'Something went wrong', { errors: [{ message: 'Something went wrong' }] }))).toBeNull()
    expect(refusalCode(new ApiError(504, 'Gateway timeout'))).toBeNull()
  })
})
