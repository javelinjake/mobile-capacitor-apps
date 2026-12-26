import type { PlasticId } from '@ld/little-fixing-core'
import type { Stuff } from '@/world/art/mat/carve'
import { INK } from '@/world/art/icons/ink'

/** The lit side, the face, the shaded side and the edge of a line in each plastic: the colours of the spools. */
const letters = (four: string) => [...four].map(letter => INK[letter]!) as unknown as Stuff

const LINES: Record<PlasticId, Stuff> = {
  PLA: letters('PRrm'),
  PETG: letters('XTtB'),
  TPU: letters('AYyh'),
  ASA: letters('QuUq'),
  Nylon: letters('WEwf'),
}

export const lineIn = (plastic: PlasticId | null): Stuff => LINES[plastic ?? 'PLA']
