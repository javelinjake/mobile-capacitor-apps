export interface LostConfig {
  minPlayers: number
  /** One entry per shift. `lookalikes` deals from as few families as will do; `byWords` hides the customers' pictures. */
  shifts: { lookalikes: boolean, byWords: boolean }[]
  shiftMs: number
  /** After the deadline the server still takes a send that was already on its way. */
  sendGraceMs: number
  /** How often the room checks, during a shift, for customers left waiting on someone who has gone. */
  checkMs: number
  /** Between shifts: the room's total, and the one to beat. */
  breakMs: number
  /** Items on each counter, at most and at least. Fewer each in a big room, so the back room is never empty. */
  counterSize: number
  minCounter: number
  /** Sending the wrong item: it comes back, and you cannot send anything for this long. */
  wrongLockMs: number
  /** Sending a customer away unserved. */
  skipLockMs: number
  /** Room points come from these: each right item you send, and each customer served at your counter. */
  sendPoints: number
  servePoints: number
}

export const LOST_CONFIG: LostConfig = {
  minPlayers: 3,
  shifts: [{ lookalikes: false, byWords: false }, { lookalikes: true, byWords: true }],
  shiftMs: 60_000,
  sendGraceMs: 800,
  checkMs: 3_000,
  breakMs: 9_000,
  counterSize: 6,
  minCounter: 3,
  wrongLockMs: 3_000,
  skipLockMs: 4_000,
  sendPoints: 1,
  servePoints: 1,
}

export function lostConfigProblems(config: LostConfig): string[] {
  const problems: string[] = []
  if (config.minPlayers < 3)
    problems.push('lost.minPlayers must be at least 3 (customers want what is on someone else\'s counter)')
  for (const [name, value] of [['shiftMs', config.shiftMs], ['breakMs', config.breakMs], ['checkMs', config.checkMs], ['counterSize', config.counterSize], ['minCounter', config.minCounter]] as const) {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`lost.${name} must be a positive number`)
  }
  if (config.minCounter > config.counterSize)
    problems.push('lost.minCounter cannot be more than lost.counterSize')
  if (config.shifts.length === 0)
    problems.push('lost.shifts needs at least one shift')
  return problems
}
