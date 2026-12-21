import type { LimiterConfig } from '../../src/limiter'
import { describe, expect, it } from 'vitest'
import { SERVER } from '../../src/config'
import { blockedFor, emptyLimiterState, ipKey, limiterExpiresAt, LookupGuard, recordFailure } from '../../src/limiter'

const config: LimiterConfig = { maxFailures: 3, windowMs: 60_000, blockMs: 60_000, blockGrowth: 2, maxBlockMs: 200_000, forgetAfterMs: 600_000, busyRetryMs: 1_000 }
const START = 1_000_000

/** Makes a lookup and says how it went, as the Worker does. Returns what `take` answered. */
function lookup(guard: LookupGuard, now: number, failed: boolean): number {
  const waitMs = guard.take(now)
  if (waitMs === 0)
    guard.settle(failed, now)
  return waitMs
}

describe('the lookup limit', () => {
  it('ships with about ten failed lookups a minute', () => {
    expect(SERVER.lookups.maxFailures).toBe(10)
    expect(SERVER.lookups.windowMs).toBe(60_000)
  })

  it('never counts a lookup that found its room', () => {
    const guard = new LookupGuard(emptyLimiterState(), config)
    for (let index = 0; index < 50; index++)
      expect(lookup(guard, START + index, false)).toBe(0)
    expect(guard.state).toEqual(emptyLimiterState())
  })

  it('blocks an address after too many failed lookups in the window', () => {
    const guard = new LookupGuard(emptyLimiterState(), config)
    expect(lookup(guard, START, true)).toBe(0)
    expect(lookup(guard, START + 1_000, true)).toBe(0)
    expect(lookup(guard, START + 2_000, true)).toBe(0)
    // The third failure blocked it: even a lookup that would succeed is refused, and told how long to wait.
    expect(lookup(guard, START + 3_000, false)).toBe(59_000)
    expect(lookup(guard, START + 62_000, false)).toBe(0)
  })

  it('forgets failures once they are older than the window', () => {
    const guard = new LookupGuard(emptyLimiterState(), config)
    lookup(guard, START, true)
    lookup(guard, START + 1_000, true)
    expect(lookup(guard, START + 61_500, true)).toBe(0)
    expect(blockedFor(guard.state, START + 61_500)).toBe(0)
    expect(guard.state.failures).toEqual([START + 61_500])
  })

  it('blocks for longer each time, up to a ceiling', () => {
    let state = emptyLimiterState()
    let now = START
    const lengths: number[] = []
    for (let block = 0; block < 4; block++) {
      for (let index = 0; index < config.maxFailures; index++)
        state = recordFailure(state, now, config)
      lengths.push(blockedFor(state, now))
      now = state.blockedUntil + 1
    }
    expect(lengths).toEqual([60_000, 120_000, 200_000, 200_000])
  })

  it('starts again from the short block after a long quiet spell', () => {
    let state = emptyLimiterState()
    for (let index = 0; index < config.maxFailures; index++)
      state = recordFailure(state, START, config)
    const later = state.blockedUntil + config.forgetAfterMs
    for (let index = 0; index < config.maxFailures; index++)
      state = recordFailure(state, later, config)
    expect(blockedFor(state, later)).toBe(config.blockMs)
    expect(state.strikes).toBe(1)
  })

  it('counts lookups still in flight, so a burst sent at once cannot slip past', () => {
    const guard = new LookupGuard(emptyLimiterState(), config)
    const answers = Array.from({ length: 10 }, () => guard.take(START))
    expect(answers.filter(waitMs => waitMs === 0)).toHaveLength(config.maxFailures)
    expect(answers.at(-1)).toBe(config.busyRetryMs)
    // Being busy is not a strike: once the burst is answered (all found their room), the address is free again.
    for (let index = 0; index < config.maxFailures; index++)
      guard.settle(false, START + 50)
    expect(guard.take(START + 60)).toBe(0)
    expect(guard.state.strikes).toBe(0)
  })

  it('says when its state can be deleted', () => {
    expect(limiterExpiresAt(emptyLimiterState(), config)).toBe(0)
    const once = recordFailure(emptyLimiterState(), START, config)
    expect(limiterExpiresAt(once, config)).toBe(START + config.windowMs)
    let blocked = emptyLimiterState()
    for (let index = 0; index < config.maxFailures; index++)
      blocked = recordFailure(blocked, START, config)
    expect(limiterExpiresAt(blocked, config)).toBe(blocked.blockedUntil + config.forgetAfterMs)
  })

  it('says only a failed lookup needs saving', () => {
    const guard = new LookupGuard(emptyLimiterState(), config)
    guard.take(START)
    expect(guard.settle(false, START)).toBe(false)
    guard.take(START)
    expect(guard.settle(true, START)).toBe(true)
  })
})

describe('the key an address is counted under', () => {
  it('uses an IPv4 address whole', () => {
    expect(ipKey('203.0.113.7')).toBe('203.0.113.7')
    expect(ipKey('::ffff:203.0.113.7')).toBe('203.0.113.7')
  })

  it('counts a whole IPv6 /64 as one address', () => {
    expect(ipKey('2001:db8:85a3:1::8a2e:370:7334')).toBe('2001:db8:85a3:1::/64')
    expect(ipKey('2001:0DB8:85A3:0001:ffff:ffff:ffff:ffff')).toBe('2001:db8:85a3:1::/64')
    expect(ipKey('2001:db8::1')).toBe('2001:db8:0:0::/64')
    expect(ipKey('::1')).toBe('0:0:0:0::/64')
  })

  it('puts requests with no address together', () => {
    expect(ipKey(null)).toBe('unknown')
    expect(ipKey('  ')).toBe('unknown')
  })
})
