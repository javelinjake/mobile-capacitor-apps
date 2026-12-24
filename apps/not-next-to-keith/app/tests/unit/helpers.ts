import type { Result, Save, Wedding } from '@ld/not-next-to-keith-core'
import { newSave } from '@ld/not-next-to-keith-core'
import dailies from '@ld/not-next-to-keith-core/weddings/daily-2026.json'
import firstTwo from '@ld/not-next-to-keith-core/weddings/first-two.json'

/** The wedding from the designs: Priya and Tom, eight chairs, Thursday 24 December 2026. */
export const PRIYA_AND_TOM = (dailies as Wedding[]).find(wedding => wedding.id === '2026-12-24')!
export const FIRST_WEDDING = (firstTwo as Wedding[]).find(wedding => wedding.id === 'first')!

export const A_RESULT: Result = { seconds: 252, keithMoves: 6, hints: 1, line: { by: 'nan', says: 'I’ll sit between them.' } }

export function saveWith(part: Partial<Save>): Save {
  return { ...newSave(), ...part }
}
