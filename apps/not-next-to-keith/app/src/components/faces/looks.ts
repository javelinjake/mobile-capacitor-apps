import type { Person } from '@ld/not-next-to-keith-core'

/** `tufts` is one each side and nothing on top. */
export type HairStyle = 'curly' | 'short' | 'long' | 'tufts' | 'bun'
export type Mouth = 'smile' | 'flat' | 'frown'

export interface Look {
  style: HairStyle
  mouth: Mouth
  /** Cross eyebrows, all day, every day. */
  brows?: boolean
  glasses?: boolean
  moustache?: boolean
  hat?: boolean
  /** Wears the veil when they are one of the couple. */
  veil?: boolean
}

export const LOOKS: Record<Person, Look> = {
  keith: { style: 'tufts', mouth: 'frown', brows: true, moustache: true },
  jean: { style: 'curly', mouth: 'frown', brows: true, glasses: true, veil: true },
  nan: { style: 'bun', mouth: 'smile', glasses: true },
  mo: { style: 'short', mouth: 'smile', moustache: true },
  dev: { style: 'short', mouth: 'flat' },
  sofia: { style: 'long', mouth: 'smile', hat: true, veil: true },
  ray: { style: 'tufts', mouth: 'flat' },
  bev: { style: 'curly', mouth: 'smile', veil: true },
  tony: { style: 'short', mouth: 'flat', glasses: true },
  pat: { style: 'short', mouth: 'smile' },
  chloe: { style: 'long', mouth: 'smile', veil: true },
  marcus: { style: 'short', mouth: 'smile' },
  priya: { style: 'long', mouth: 'smile', veil: true },
  tom: { style: 'short', mouth: 'smile' },
}

/**
 * How somebody feels just now. `usual`: their own face. `cross`: in a broken clue. `pleased`: the wedding is done, which
 * for Keith and Jean means slightly less cross.
 */
export type Mood = 'usual' | 'cross' | 'pleased'

export function lookIn(person: Person, mood: Mood): Look {
  const look = LOOKS[person]
  if (mood === 'cross')
    return { ...look, mouth: 'frown', brows: true }
  if (mood === 'pleased' && person !== 'keith')
    return { ...look, mouth: look.mouth === 'frown' ? 'flat' : 'smile', brows: false }
  return look
}
