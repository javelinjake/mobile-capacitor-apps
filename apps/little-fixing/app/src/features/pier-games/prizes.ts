import type { Prize, PrizeKind } from '@ld/little-fixing-core'
import { DUCKS, EGG } from '@ld/little-fixing-core'

/** What each prize looks like, by the name of its icon. */

/** One in particular. */
export function prizeIcon(prize: Prize): string {
  switch (prize.kind) {
    case 'duck': return prize.duck
    case 'egg': return EGG
    case 'finish': return `spool-${prize.finish}`
    case 'card': return 'card'
  }
}

/** Any of them. */
export const KIND_ICONS: Record<PrizeKind, string> = { duck: DUCKS[0].id, egg: EGG, finish: 'spool-silk', card: 'card' }
