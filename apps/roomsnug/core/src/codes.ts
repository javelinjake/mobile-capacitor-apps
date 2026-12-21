import type { Rng } from '@ld/utils/random/rng'
import type { GameConfig } from './config'
import type { RoomCode } from './types'

/** What someone typed, as a code: capitals, and anything outside the alphabet dropped. "bk-trm" reads "BKTRM". */
export function normaliseCode(input: string, config: GameConfig): string {
  const allowed = new Set(config.codes.alphabet)
  return [...input.toUpperCase()].filter(letter => allowed.has(letter)).join('').slice(0, config.codes.length)
}

export function isRoomCode(input: string, config: GameConfig): input is RoomCode {
  return input.length === config.codes.length && [...input].every(letter => config.codes.alphabet.includes(letter))
}

/** A random code. The caller checks it is not in use and retries on a clash. */
export function generateCode(rng: Rng, config: GameConfig): RoomCode {
  let code = ''
  for (let index = 0; index < config.codes.length; index++)
    code += config.codes.alphabet[rng.int(0, config.codes.alphabet.length - 1)]
  return code
}
