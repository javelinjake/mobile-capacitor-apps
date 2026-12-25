import type { PlasticId } from '@ld/little-fixing-core'

/** A spool of plastic. `P` is the lit side of the plastic on it and `R` the rest. */
const SPOOL = [
  '............',
  '.eeeeeeeeee.',
  'eeeeeeeeeeee',
  '.KKKKKKKKKK.',
  '..PPRRRRRR..',
  '..PPRRRRRR..',
  '..PPRRRRRR..',
  '..PPRRRRRR..',
  '.KKKKKKKKKK.',
  'eeeeeeeeeeee',
  '.eeeeeeeeee.',
  '............',
]

/** The lit side and the rest, in the letters of `ink.ts`. In the order of the spools on your bedroom shelf. */
const PLASTIC_INK: Record<PlasticId, readonly [string, string]> = {
  PLA: ['P', 'R'],
  PETG: ['T', 't'],
  TPU: ['A', 'Y'],
  ASA: ['u', 'U'],
  Nylon: ['W', 'w'],
}

/** `spool-PLA`, `spool-PETG` and so on. */
export const SPOOLS: Record<string, readonly string[]> = Object.fromEntries(
  Object.entries(PLASTIC_INK).map(([plastic, [lit, rest]]) => [
    `spool-${plastic}`,
    SPOOL.map(row => row.replace(/[PR]/g, letter => letter === 'P' ? lit : rest)),
  ]),
)
