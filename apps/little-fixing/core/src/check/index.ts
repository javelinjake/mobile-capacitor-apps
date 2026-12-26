import type { Part, Village } from '../rules/types'
import type { Said, Words } from './words'
import { everyPart } from '../rules/items'
import { LONGEST_LINE } from '../story/types'
import { suits } from './clues'
import { checkBench } from './fits'
import { checkMistakes } from './mistakes'
import largest from './printers.json'
import { checkPuzzles } from './puzzles'
import { checkQuests } from './quests'
import { reach, waitsFor } from './reach'

export { suits } from './clues'
export { suitsFit } from './fits'
export { checkMistakes } from './mistakes'
export { checkAnswer, checkBoard, checkDrawing } from './puzzles'
export { reach } from './reach'
export { villageWords } from './words'
export type { Said, Words } from './words'

/**
 * Reads the whole village and says what is wrong with it, in plain words. An empty list is a village where every clue
 * points at one plastic and one kind of fit, everything fits its printer and its speech box, everything can be got to, and
 * every puzzle at the bench has one right answer.
 */
export function checkVillage(village: Village, words: Words): string[] {
  const reached = reach(village)
  return [
    ...everyPart(village).flatMap(part => checkClue(part)),
    ...everyPart(village).flatMap(part => checkSizes(part)),
    ...checkBench(village),
    ...checkMistakes(village),
    ...[...words.lines, ...writtenInTheVillage(village)].flatMap(checkLine),
    ...words.people.filter(who => !village.parts.some(part => part.who === who)).map(who => `${who} has nothing to ask for`),
    ...village.parts.filter(({ id }) => !reached.parts.has(id)).map(({ id, name }) => `${name} can never be mended. It waits for ${waitsFor(village, reached, id)}`),
    ...village.areas.filter(({ id }) => !reached.areas.has(id)).map(({ name }) => `${name} can never be reached`),
    ...village.places.filter(({ area }) => !reached.areas.has(area)).map(({ name }) => `${name} can never be bought`),
    ...checkPuzzles(village),
    ...checkQuests(village, reached),
  ]
}

function checkClue({ name, clue, plastic }: Part): string[] {
  const found = suits(clue)
  if (found.length === 1 && found[0] === plastic)
    return []
  const points = found.length === 0 ? 'nothing the check knows' : found.join(' and ')
  return [`${name}: “${clue}” points at ${points}, and it should be ${plastic}`]
}

/** Only the lens gear is bigger than a printer. That is why it comes in eight pieces. */
function checkSizes({ name, sizes, big, pieces }: Part): string[] {
  const room = big ? largest.large : largest.small
  return pieces ? [] : sizes.filter(({ mm }) => mm > room).map(size => `${name}: ${size.name}, ${size.mm} mm, is too big for the ${big ? 'large' : 'small'} printer, which takes ${room}`)
}

/** Everything the village itself puts on the screen. */
function writtenInTheVillage({ parts: sixty, extras, everyday, areas, places, plastics, finishes, gear }: Village): Said[] {
  const parts = [...sixty, ...extras]
  return [
    ...[...parts, ...everyday, ...areas, ...places, ...finishes, ...gear].map(({ id, name }) => ({ from: id, words: name })),
    ...[...plastics, ...gear].map(({ id, goodFor }) => ({ from: id, words: goodFor })),
    ...[...plastics, ...finishes].map(({ id, inShort }) => ({ from: id, words: inShort })),
    ...parts.map(({ id, clue }) => ({ from: id, words: clue })),
    ...parts.flatMap(({ id, fitClue }) => fitClue ? [{ from: id, words: fitClue }] : []),
  ]
}

function checkLine({ from, words }: Said): string[] {
  const start = words.length > 40 ? `${words.slice(0, 40)}…` : words
  return [
    ...words.length > LONGEST_LINE ? [`${from}: “${start}” is ${words.length} characters, and a speech box holds ${LONGEST_LINE}`] : [],
    ...words.trim() === '' ? [`${from}: a line with nothing in it`] : [],
    ...words.match(/['"`]/) ? [`${from}: “${start}” has a straight quote in it`] : [],
    ...words.match(/[—–]/) ? [`${from}: “${start}” has a dash in it`] : [],
  ]
}
