import type { ConsentState } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { createTelemetry } from '../src'
import { postHogSink } from '../src/browser'

const calls: string[] = []
const posthog = {
  init: vi.fn(() => calls.push('init')),
  opt_in_capturing: vi.fn(() => calls.push('opt_in')),
  opt_out_capturing: vi.fn(() => calls.push('opt_out')),
  capture: vi.fn(),
  identify: vi.fn(),
  reset: vi.fn(() => calls.push('reset')),
}

vi.mock('posthog-js', () => ({ default: posthog }))

const yes: ConsentState = { analytics: true, crashReports: false, decided: true }
const no: ConsentState = { analytics: false, crashReports: false, decided: true }

describe('postHogSink', () => {
  it('opts back in when consent is given after an earlier no', async () => {
    const telemetry = createTelemetry({ analytics: postHogSink({ key: 'phc_test' }) })

    await telemetry.setConsent(yes)
    await telemetry.setConsent(no)
    await telemetry.setConsent(yes)

    expect(calls).toEqual(['init', 'opt_in', 'reset', 'opt_out', 'init', 'opt_in'])
    // Opting in is not itself recorded as an event.
    expect(posthog.opt_in_capturing).toHaveBeenCalledWith({ captureEventName: false })
  })
})
