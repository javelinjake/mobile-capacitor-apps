import type { FinishId, PlasticId } from '@ld/little-fixing-core'
import type { Stuff } from './carve'
import { FINISH_TONES } from '../icons/finished'
import { INK } from '../icons/ink'

const letters = (four: string) => [...four].map(letter => INK[letter]!) as unknown as Stuff

/** The lit side, the face, the shaded side and the edge of something printed in each plastic: the colours of the spools. */
export const PLASTICS: Record<PlasticId, Stuff> = {
  PLA: letters('PRrm'),
  PETG: letters('XTtB'),
  TPU: letters('AYyh'),
  ASA: letters('QuUq'),
  Nylon: letters('WEwf'),
}

/** What a whole plate of things is made in: a plastic, or a finish off the rack. */
export type MadeIn = PlasticId | FinishId

/** The same four for either. */
export const stuffOf = (madeIn: MadeIn): Stuff => madeIn in FINISH_TONES ? FINISH_TONES[madeIn as FinishId] : PLASTICS[madeIn as PlasticId]
