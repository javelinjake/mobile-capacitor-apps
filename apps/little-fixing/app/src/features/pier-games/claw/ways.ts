import type { Over } from '@ld/little-fixing-core'

/** The four ways to slide the claw: a button and an arrow key for each. */
export const WAYS = [
  { label: 'Left', sign: '←', key: 'ArrowLeft', by: { across: -1 } },
  { label: 'Right', sign: '→', key: 'ArrowRight', by: { across: 1 } },
  { label: 'Further back', sign: '↑', key: 'ArrowUp', by: { back: 1 } },
  { label: 'Nearer', sign: '↓', key: 'ArrowDown', by: { back: -1 } },
] as const satisfies readonly { label: string, sign: string, key: string, by: Partial<Over> }[]
