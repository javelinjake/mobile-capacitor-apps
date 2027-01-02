import type { Balance } from './config'

/**
 * Where Dave has got to, in courses, once he has been overtaken `passes` times. He is always a bit deeper, and each time
 * you catch him he goes off and digs a bit further ahead than before.
 */
export function daveAt(balance: Balance, passes: number, start = 0): number {
  const { first, gap, wider } = balance.dave
  return start + Math.round(first + gap * (wider ** passes - 1) / (wider - 1))
}
