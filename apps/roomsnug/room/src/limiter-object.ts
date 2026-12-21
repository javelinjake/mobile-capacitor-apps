import type { Env } from './env'
import type { LimiterState } from './limiter'
import { DurableObject } from 'cloudflare:workers'
import { SERVER } from './config'
import { emptyLimiterState, LookupGuard } from './limiter'

const STATE = 'state'

/**
 * The count for one IP address and one kind of request: failed lookups, or rooms made (see `limiter.ts` for the
 * rules). The address is only the object's name: it is never written to storage. Nothing is stored until a request
 * is counted, and an alarm deletes what was stored once the address has been quiet, so these objects do not pile up.
 */
export class LookupLimiter extends DurableObject<Env> {
  private readonly guard: LookupGuard

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.guard = new LookupGuard(ctx.storage.kv.get<LimiterState>(STATE) ?? emptyLimiterState(), SERVER.lookups)
  }

  /** Asks to make a request. 0 means go ahead; anything else is how many milliseconds to wait. */
  take(): number {
    return this.guard.take(Date.now())
  }

  /** Says how the request went, and whether it is one that counts (a failed lookup, a room made). */
  async settle(counted: boolean): Promise<void> {
    if (!this.guard.settle(counted, Date.now()))
      return
    this.ctx.storage.kv.put(STATE, this.guard.state)
    await this.ctx.storage.setAlarm(this.guard.expiresAt())
  }

  async alarm(): Promise<void> {
    const expiresAt = this.guard.expiresAt()
    if (Date.now() < expiresAt)
      return this.ctx.storage.setAlarm(expiresAt)
    this.guard.state = emptyLimiterState()
    await this.ctx.storage.deleteAll()
  }
}
