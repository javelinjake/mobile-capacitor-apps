import type { Part, Village } from '../rules/types'
import type { Said, Words } from './words'
import { isOfAChapter } from '../rules/chapter-jobs'
import { everyPart, find } from '../rules/items'
import { THE_LIGHT } from '../rules/other-light'
import { villages } from '../rules/villages'
import { customers } from '../story/customers'
import { partWords } from '../story/parts'
import { LONGEST_LINE } from '../story/types'
import { villageCustomers } from '../story/villages'
import { checkApart } from './apart'
import { checkAway } from './away'
import { checkBigDays } from './big-days'
import { checkBlocks } from './blocks'
import { checkChapters } from './chapters'
import { suits } from './clues'
import { checkCustomers } from './customers'
import { checkBench } from './fits'
import { checkGames } from './games'
import { checkMistakes } from './mistakes'
import { checkPresents } from './presents'
import largest from './printers.json'
import { checkPuzzles } from './puzzles'
import { checkQuestPlaces } from './quest-places'
import { checkQuests } from './quests'
import { reach, waitsFor } from './reach'
import { checkSending } from './sending'
import { checkSmallThings } from './small-things'
import { checkOtherVillage } from './villages'

export { checkApart } from './apart'
export { checkTheApp } from './app'
export type { AppFiles } from './app/files'
export { bigDaysToMake, checkBigDays } from './big-days'
export { checkBlocks } from './blocks'
export { checkChapters } from './chapters'
export { suits } from './clues'
export { checkCustomers, seemsLike } from './customers'
export { suitsFit } from './fits'
export { checkGames } from './games'
export { checkMistakes } from './mistakes'
export { checkPresents, hintsAt } from './presents'
export { checkAnswer, checkBoard, checkDrawing } from './puzzles'
export { reach } from './reach'
export { checkOtherVillage } from './villages'
export { villageWords } from './words'
export type { Said, Words } from './words'

/**
 * Reads the whole village and says what is wrong with it, in plain words. An empty list is a village where every clue
 * points at one plastic and one kind of fit, everything fits its printer, its plate and its speech box, everything can be got
 * to, and every puzzle at the bench has one right answer. The villages down the line are held to the same, and each has to
 * have all of its people, places and words.
 */
export function checkVillage(village: Village, words: Words): string[] {
  const reached = reach(village)
  const parts = everyPart(village)
  // Nobody asks for what a side quest makes: you are sent for it. Whether you ever are is for `checkQuests`. Nor for what comes in a letter.
  const askedFor = parts.filter(({ comesFrom }) => comesFrom !== 'quest' && comesFrom !== 'letter')
  // Every chapter after the ending waits for the light, and once is enough to be told that it never comes on.
  const staysDark = !reached.parts.has(THE_LIGHT) || checkSizes(find(village, THE_LIGHT)).length > 0
  const isReached = (id: string) => reached.parts.has(id) || (staysDark && isOfAChapter(id))
  return [
    ...parts.filter(({ id, comesFrom }) => !partWords[id] && comesFrom !== 'quest').map(({ name }) => `${name}: nobody has written any words for it`),
    ...parts.flatMap(part => checkClue(part)),
    ...parts.flatMap(part => checkSizes(part)),
    ...checkBench(village),
    ...checkMistakes(village),
    ...[...words.lines, ...writtenInTheVillage(village)].flatMap(checkLine),
    ...words.people.filter(who => !askedFor.some(part => part.who === who)).map(who => `${who} has nothing to ask for`),
    ...askedFor.filter(({ id }) => !isReached(id)).map(({ id, name }) => `${name} can never be mended. It waits for ${waitsFor(village, reached, id)}`),
    ...village.areas.filter(({ id }) => !reached.areas.has(id)).map(({ name }) => `${name} can never be reached`),
    ...villages.filter(({ id }) => !reached.areas.has(id)).map(({ name }) => `The railcar never goes to ${name}`),
    ...village.places.filter(({ area }) => !reached.areas.has(area)).map(({ name }) => `${name} can never be bought`),
    ...checkPuzzles(village),
    ...checkApart(),
    ...checkQuests(village, reached),
    ...checkQuestPlaces(village),
    ...checkBigDays(village),
    ...villages.flatMap(one => checkOtherVillage(village, one)),
    ...checkChapters(),
    ...checkAway(),
    ...checkSending(),
    ...checkSmallThings(),
    ...checkCustomers([...customers, ...villageCustomers]),
    ...checkGames(village),
    ...checkPresents(village),
    ...checkBlocks(village),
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
function writtenInTheVillage({ parts: sixty, extras, everyday, designs, areas, places, plastics, finishes, gear }: Village): Said[] {
  const parts = [...sixty, ...extras]
  return [
    ...[...parts, ...everyday, ...designs, ...areas, ...villages, ...places, ...finishes, ...gear].map(({ id, name }) => ({ from: id, words: name })),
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
