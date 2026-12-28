import type { FinishId, PlasticId } from '@ld/little-fixing-core'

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

/** What is wound on a spool in a finish: the four rows between its ends. A shine, a grain, a light and a scatter of shell. */
const FINISH_ROWS: Record<FinishId, readonly [string, string, string, string]> = {
  silk: ['..kkWWkkkW..', '..kWWkkkWW..', '..WWkkkWWk..', '..WkkkWWkk..'],
  wood: ['..iiZiiiZi..', '..ZZiZZZiZ..', '..iiiiZiii..', '..ZiZZiZZi..'],
  glow: ['..XXLLLLXL..', '..XLLXXLLL..', '..XLLXXLLL..', '..XXLLLLXL..'],
  beach: ['..EEaTaaaE..', '..EaaaaEaa..', '..EaEaaaTa..', '..EETaaEaa..'],
}
const WOUND = 4

/** `spool-PLA`, `spool-PETG` and so on, and then `spool-silk` and the other finishes. */
export const SPOOLS: Record<string, readonly string[]> = Object.fromEntries([
  ...Object.entries(PLASTIC_INK).map(([plastic, [lit, rest]]) => [
    `spool-${plastic}`,
    SPOOL.map(row => row.replace(/[PR]/g, letter => letter === 'P' ? lit : rest)),
  ]),
  ...Object.entries(FINISH_ROWS).map(([finish, rows]) => [`spool-${finish}`, SPOOL.map((row, down) => rows[down - WOUND] ?? row)]),
])
