import { describe, expect, it, vi } from 'vitest'
import { createAppTelemetry } from '../src/app-telemetry'

const started = vi.hoisted(() => ({ sentry: vi.fn(), posthog: vi.fn() }))

vi.mock('../src/browser', () => ({
  sentrySink: (config: unknown) => async () => {
    started.sentry(config)
    return { captureError: vi.fn(), setUser: vi.fn(), shutdown: vi.fn() }
  },
  postHogSink: (config: unknown) => async () => {
    started.posthog(config)
    return { capture: vi.fn(), identify: vi.fn(), reset: vi.fn(), shutdown: vi.fn() }
  },
}))

function memoryStorage() {
  const data = new Map<string, string>()
  return { data, get: async (key: string) => data.get(key) ?? null, set: async (key: string, value: string) => void data.set(key, value) }
}

const sentry = { dsn: 'https://key@sentry.example.com/1', release: '1.0.0+1', environment: 'prod', production: true }

describe('createAppTelemetry', () => {
  it('offers nothing without keys, or crash reports outside a production build', () => {
    const none = createAppTelemetry({ storage: memoryStorage(), sentry: { ...sentry, dsn: ' ' }, posthog: { key: '' } })
    expect([none.crashReportsAvailable, none.analyticsAvailable]).toEqual([false, false])
    expect(createAppTelemetry({ storage: memoryStorage(), sentry: { ...sentry, production: false } }).crashReportsAvailable).toBe(false)
  })

  it('keeps each choice, starts only the SDK agreed to, and applies the saved choice at the next launch', async () => {
    started.sentry.mockClear()
    started.posthog.mockClear()
    const storage = memoryStorage()
    const app = createAppTelemetry({ storage, sentry, posthog: { key: 'phc_public' } })
    expect([app.crashReportsAvailable, app.analyticsAvailable]).toEqual([true, true])
    expect(app.crashReportsOn()).toBe(false)

    await app.setCrashReports(true)
    expect(app.crashReportsOn()).toBe(true)
    expect(started.sentry).toHaveBeenCalledWith(expect.objectContaining({ dsn: sentry.dsn, release: '1.0.0+1' }))
    expect(started.posthog).not.toHaveBeenCalled()
    expect(JSON.parse(storage.data.get('telemetry-consent')!)).toMatchObject({ crashReports: true, analytics: false, decided: true })

    const next = createAppTelemetry({ storage, sentry })
    await next.start()
    expect(next.crashReportsOn()).toBe(true)
  })
})
