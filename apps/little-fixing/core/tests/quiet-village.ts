import type { Save } from '../src/rules/types'
import { village } from '../src/rules/village'
import { scenes } from '../src/story/scenes'
import { afterwards, downTheLine, everywhere, fitted, kerbOver, lightAnswered, questsOver, saveWith, yourHouse } from './save-with'

/** Every scene there is, but the two that put something in the notebook, and a look at the board of plans. */
export const everyScene = [...scenes.filter(({ asks }) => !asks).map(({ id }) => id), 'been-plans-board']

/**
 * Everything mended long ago but these, everything heard, nobody with a side quest and nothing on the kerb. The lens gear is
 * still to do, or people would start to want another of things, and nobody can ask for that from the first works bay.
 */
export function quiet(day: number, unmended: string[] = [], changes: Partial<Save> = {}): Save {
  const mended = village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear' && !unmended.includes(id))
  return saveWith({ day, hasTicket: true, open: everywhere, place: 'works-1', fitted: fitted(...mended, ...yourHouse, ...afterwards), flashes: lightAnswered, seen: everyScene, quests: questsOver, apart: kerbOver, ...changes })
}

/**
 * Long after the light, with nothing to save up for and nothing left to do down the line either. Every part went in in a
 * plastic that nobody would want another of, or half the village would.
 */
export function nothingLeft(day: number, unmended: string[] = [], changes: Partial<Save> = {}): Save {
  const mended = village.parts.filter(({ id }) => !unmended.includes(id))
  const wrong = mended.map(({ id, plastic, pieces }) => [id, { day: 1, plastic: plastic === 'PLA' ? 'PETG' as const : 'PLA' as const, pieces: pieces ?? 1 }] as const)
  return quiet(day, unmended, { place: 'works-2', fitted: { ...fitted(...downTheLine, ...yourHouse, ...afterwards), ...Object.fromEntries(wrong) }, ...changes })
}
