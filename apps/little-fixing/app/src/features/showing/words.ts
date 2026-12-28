import type { Save } from '@ld/little-fixing-core'
import { copyName, copySells, dayInWords, findItem, isUnsigned, pounds, readCopy, shelfChoices, village, whoSent, windowChoices } from '@ld/little-fixing-core'

/** What there is to put up, on the shelf in your room or in Pat’s window, and what it says about each. */

export interface ToShow {
  /** What the box for the stall calls it: `dragon-eggs in silk`. */
  key: string
  name: string
  about: string
}

const inTheBox = (save: Save, key: string) => save.stock[key] ?? 0

/** Who it was for, if somebody needed it. Bex has kept the first of every one. */
function whereFrom(save: Save, key: string): string {
  const { item, finish } = readCopy(key)
  const part = [...village.parts, ...village.extras].find(({ id }) => id === item)
  const fitted = save.fitted[item]
  if (part && fitted && !finish) {
    const who = part.area === 'home' ? 'the house' : isUnsigned(save, item) ? 'somebody' : part.who
    return `The first one, for ${who}, on ${dayInWords(fitted.day, save.day)}`
  }
  const sender = whoSent(item)
  if (sender)
    return sender
  return inTheBox(save, key) > 0 ? `${inTheBox(save, key)} in the box` : 'One you kept'
}

export function forTheShelf(save: Save): ToShow[] {
  return shelfChoices(village, save).map(key => ({ key, name: copyName(village, readCopy(key)), about: whereFrom(save, key) }))
}

/** What is in the box comes first, because that is all she can sell. */
export function forTheWindow(save: Save): ToShow[] {
  return windowChoices(village, save)
    .sort((one, other) => Number(inTheBox(save, other) > 0) - Number(inTheBox(save, one) > 0))
    .map(key => ({
      key,
      name: copyName(village, readCopy(key)),
      about: `${pounds(copySells(village, readCopy(key)))}, ${inTheBox(save, key) > 0 ? `${inTheBox(save, key)} in the box` : 'none in the box'}`,
    }))
}

/** "The dragon eggs" are on it, and "the gate handle" is. */
export const inShort = (key: string): string => `the ${findItem(village, readCopy(key).item).name.toLowerCase()}`
