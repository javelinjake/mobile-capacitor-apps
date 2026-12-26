import type { PlasticId } from '@ld/little-fixing-core'
import type { Stuff } from './carve'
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
