import type { GameConfig } from '@ld/roomsnug-core'
import type { Rng } from '@ld/utils/random/rng'
import { generateCode } from '@ld/roomsnug-core'

/** Whether a code contains a run of letters nobody wants to read out. */
export function isUnfortunate(code: string, blocklist: readonly string[]): boolean {
  return blocklist.some(run => code.includes(run))
}

/**
 * A new room code that nobody else has. `claim` takes the code for a new room and says whether it got it: asking
 * and taking are one step, so two rooms made at the same moment can never share a code. Null when every try was
 * unlucky, which the caller reports as "try again".
 */
export async function claimCode(input: {
  rng: Rng
  config: GameConfig
  blocklist: readonly string[]
  maxTries: number
  claim: (code: string) => Promise<boolean>
}): Promise<string | null> {
  for (let attempt = 0; attempt < input.maxTries; attempt++) {
    const code = generateCode(input.rng, input.config)
    if (isUnfortunate(code, input.blocklist))
      continue
    if (await input.claim(code))
      return code
  }
  return null
}
