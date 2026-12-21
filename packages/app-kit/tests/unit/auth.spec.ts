import type { AuthApi } from '@ld/api-client'
import { ApiError } from '@ld/api-client'
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { createAuthActions, formatError, registerSchema } from '../../src'

describe('createAuthActions', () => {
  it('points the email links at the public web origin', async () => {
    const authApi = {
      signUpWithEmail: vi.fn(async () => ({ needsVerification: true })),
      requestPasswordReset: vi.fn(async () => undefined),
      resetPassword: vi.fn(async () => undefined),
    } as unknown as AuthApi
    const actions = createAuthActions(authApi, () => 'https://app.example.com')

    await actions.registerWithEmail({ name: 'Ada', email: 'ada@example.com', password: 'long-enough' })
    await actions.requestPasswordReset('ada@example.com')
    await actions.completePasswordReset('token', 'new-password')
    expect(authApi.signUpWithEmail).toHaveBeenCalledWith({ name: 'Ada', email: 'ada@example.com', password: 'long-enough', callbackURL: 'https://app.example.com/login?verified=1' })
    expect(authApi.requestPasswordReset).toHaveBeenCalledWith('ada@example.com', 'https://app.example.com/reset-password')
    expect(authApi.resetPassword).toHaveBeenCalledWith('token', 'new-password')
  })
})

describe('registerSchema', () => {
  it('asks for a name and a password the api accepts', () => {
    expect(v.safeParse(registerSchema, { name: ' ', email: 'ada@example.com', password: 'long-enough' }).success).toBe(false)
    expect(v.safeParse(registerSchema, { name: 'Ada', email: 'ada@example.com', password: 'short' }).success).toBe(false)
    expect(v.safeParse(registerSchema, { name: 'Ada', email: 'ada@example.com', password: 'long-enough' }).success).toBe(true)
  })
})

describe('formatError', () => {
  it('says the api\'s message, or that the person appears to be offline', () => {
    expect(formatError(new ApiError(409, 'That email is taken'))).toBe('That email is taken')
    expect(formatError(new TypeError('Failed to fetch'))).toMatch(/offline/)
    expect(formatError({ message: 'Odd' })).toBe('Odd')
  })
})
