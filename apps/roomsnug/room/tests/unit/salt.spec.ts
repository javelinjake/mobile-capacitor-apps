import { describe, expect, it } from 'vitest'
import { DEV_SALT, deviceSalt } from '../../src/salt'

describe('the device salt', () => {
  it('is the secret DEVICE_SALT whenever it is set', () => {
    expect(deviceSalt({ DEVICE_SALT: 'secret' })).toBe('secret')
    expect(deviceSalt({ DEVICE_SALT: 'secret', ALLOW_DEV_SALT: '1' })).toBe('secret')
  })

  it('falls back to the development salt only when `pnpm dev` allows it', () => {
    expect(deviceSalt({ ALLOW_DEV_SALT: '1' })).toBe(DEV_SALT)
    expect(deviceSalt({ DEVICE_SALT: '', ALLOW_DEV_SALT: '1' })).toBe(DEV_SALT)
  })

  it('is missing on a deployed server with no secret, so the server refuses to run', () => {
    expect(deviceSalt({})).toBeNull()
    expect(deviceSalt({ DEVICE_SALT: '' })).toBeNull()
    expect(deviceSalt({ ALLOW_DEV_SALT: 'true' })).toBeNull()
  })
})
