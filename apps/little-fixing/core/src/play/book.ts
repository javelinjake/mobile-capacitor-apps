import type { Save, Village, Who } from '../rules/types'
import type { Outcome } from './outcome'
import { AT_THE_GATE, isEverybodyAtTheGate, keepBookShells } from '../rules/book'
import { atTheGate } from '../story/book'
import { quietly } from './outcome'

/** One line from everybody at your gate, the first time you talk to them that morning. */
export function gateTalk(save: Save, who: Who): Outcome | null {
  const said = `${AT_THE_GATE}${who}`
  if (!isEverybodyAtTheGate(save) || save.seen.includes(said))
    return null
  return { save: { ...save, seen: [...save.seen, said] }, says: [{ who, words: atTheGate[who] }] }
}

/** You have looked, so whatever it says is yours is yours for good. */
export const bookOpened = (village: Village, save: Save): Outcome => quietly(keepBookShells(village, save))
