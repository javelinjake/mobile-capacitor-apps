import { describe, expect, it } from 'vitest'
import { buildAuthOptions } from '../../src/auth/options'
import { resolveBackendEnv } from '../../src/env'

const DAY = 60 * 60 * 24

function sessionOf(sessionDays?: number) {
  return buildAuthOptions({ appName: 'Test', env: resolveBackendEnv(), methods: { anonymous: true }, trustedOrigins: [], sessionDays }).session
}

describe('how long a sign-in lasts', () => {
  it('is 30 days from the last day it was used', () => {
    expect(sessionOf()).toMatchObject({ expiresIn: 30 * DAY, updateAge: DAY })
  })

  it('is longer for an app that asks', () => {
    expect(sessionOf(365)).toMatchObject({ expiresIn: 365 * DAY, updateAge: DAY })
  })
})
