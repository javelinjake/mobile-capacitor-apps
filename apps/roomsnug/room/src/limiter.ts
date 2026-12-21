/**
 * The guard against guessing room codes: a count of failed lookups per IP address, with no platform in it. A lookup
 * that finds its room costs nothing, so eight phones on one wifi joining the same room never trip it.
 */
export interface LimiterConfig {
  /** This many failed lookups inside the window blocks the address. */
  maxFailures: number
  windowMs: number
  /** The first block lasts this long. */
  blockMs: number
  /** Each block after that lasts this many times longer than the last... */
  blockGrowth: number
  /** ...up to this. */
  maxBlockMs: number
  /** An address that has stayed out of trouble this long starts again from nothing. */
  forgetAfterMs: number
  /** What a caller is told to wait when the address is only busy (too many lookups in flight), not blocked. */
  busyRetryMs: number
}

/** What is kept for one address. Times are the server's. */
export interface LimiterState {
  /** When each recent failed lookup happened. */
  failures: number[]
  blockedUntil: number
  /** How many times this address has been blocked. Each one makes the next block longer. */
  strikes: number
}

export const emptyLimiterState = (): LimiterState => ({ failures: [], blockedUntil: 0, strikes: 0 })

/** How long this address is still blocked for. Zero when it is not. */
export function blockedFor(state: LimiterState, now: number): number {
  return Math.max(0, state.blockedUntil - now)
}

/** The state after one more failed lookup. */
export function recordFailure(state: LimiterState, now: number, config: LimiterConfig): LimiterState {
  const forgiven = state.strikes > 0 && now - state.blockedUntil >= config.forgetAfterMs
  const strikes = forgiven ? 0 : state.strikes
  const failures = [...state.failures.filter(at => now - at < config.windowMs), now]
  if (failures.length < config.maxFailures)
    return { failures, blockedUntil: state.blockedUntil, strikes }
  const length = Math.min(config.maxBlockMs, config.blockMs * config.blockGrowth ** strikes)
  return { failures: [], blockedUntil: now + length, strikes: strikes + 1 }
}

/** When nothing here matters any more and the state can be deleted. */
export function limiterExpiresAt(state: LimiterState, config: LimiterConfig): number {
  const lastFailure = state.failures.at(-1)
  return Math.max(
    lastFailure === undefined ? 0 : lastFailure + config.windowMs,
    state.strikes > 0 ? state.blockedUntil + config.forgetAfterMs : 0,
  )
}

/**
 * One address's lookups. A lookup is taken before the room is asked and settled once the answer is known, and a
 * lookup still in flight counts as a failure until then. Without that, a burst of guesses sent at the same moment
 * would all be let through before the first one had been counted.
 */
export class LookupGuard {
  state: LimiterState
  /** Lookups taken and not yet settled. Kept in memory only: losing it forgives a handful of requests at most. */
  private pending = 0
  private readonly config: LimiterConfig

  constructor(state: LimiterState, config: LimiterConfig) {
    this.state = state
    this.config = config
  }

  /** Asks to make a lookup. Returns 0 to go ahead, or how many milliseconds to wait before trying again. */
  take(now: number): number {
    const blocked = blockedFor(this.state, now)
    if (blocked > 0)
      return blocked
    const recent = this.state.failures.filter(at => now - at < this.config.windowMs).length
    if (recent + this.pending >= this.config.maxFailures)
      return this.config.busyRetryMs
    this.pending++
    return 0
  }

  /** The lookup taken earlier has its answer. Returns true when the state changed and should be saved. */
  settle(failed: boolean, now: number): boolean {
    this.pending = Math.max(0, this.pending - 1)
    if (!failed)
      return false
    this.state = recordFailure(this.state, now, this.config)
    return true
  }

  expiresAt(): number {
    return limiterExpiresAt(this.state, this.config)
  }
}

/**
 * The key an address is counted under. An IPv6 customer is usually handed a whole /64, so counting single addresses
 * would give a guesser billions of fresh starts: the first four groups are the key. IPv4 is used whole.
 */
export function ipKey(ip: string | null): string {
  const address = (ip ?? '').trim().toLowerCase()
  if (!address)
    return 'unknown'
  if (!address.includes(':'))
    return address
  // An IPv4 address written as IPv6 (::ffff:203.0.113.7) is counted as the IPv4 address it is.
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(address)
  if (mapped)
    return mapped[1]
  const [head, tail = ''] = address.split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups = address.includes('::')
    ? [...left, ...Array.from({ length: Math.max(0, 8 - left.length - right.length) }, () => '0'), ...right]
    : left
  return `${groups.slice(0, 4).map(group => group.replace(/^0+(?=.)/, '')).join(':')}::/64`
}
