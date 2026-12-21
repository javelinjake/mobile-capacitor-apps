import type { Content, Question } from '@ld/roomsnug-core'
import * as v from 'valibot'
import christmas from '../packs/christmas.json' with { type: 'json' }
import football from '../packs/football.json' with { type: 'json' }
import starter from '../packs/starter.json' with { type: 'json' }
import promptFile from '../prompts.json' with { type: 'json' }
import { CATEGORIES } from './categories'
import { gameContent } from './games'
import { getTheme } from './themes'

/**
 * The questions with their answers, and the drawing prompts. Only the room server and the app's practice room import
 * this file. A live build of the app never does, so the answers are not on anyone's phone.
 */

export const packSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)),
  title: v.pipe(v.string(), v.minLength(1)),
  /** False until a person has checked every answer. */
  factChecked: v.boolean(),
  questions: v.array(v.object({
    id: v.string(),
    /** One of this pack's categories (see `categories.ts`), or the pack's own id for a single-topic pack. */
    category: v.pipe(v.string(), v.regex(/^[a-z-]+$/)),
    text: v.pipe(v.string(), v.minLength(8), v.maxLength(90)),
    options: v.pipe(v.array(v.pipe(v.string(), v.minLength(1), v.maxLength(22))), v.length(4)),
    answer: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(3)),
  })),
})

export type Pack = v.InferOutput<typeof packSchema>

/** The pack every room can play. */
export const FREE_PACK = 'starter'

/** The categories a pack's questions fall in, in the order of `CATEGORIES` (single-topic packs are their own). */
function categoriesOf(pack: Pack): string[] {
  const found = new Set(pack.questions.map(question => question.category))
  return [...found].sort((a, b) => CATEGORIES.findIndex(item => item.id === a) - CATEGORIES.findIndex(item => item.id === b))
}

export const packs: Pack[] = [starter, football, christmas].map(file => v.parse(packSchema, file))

export const prompts: string[] = v.parse(v.object({ prompts: v.array(v.pipe(v.string(), v.minLength(4), v.maxLength(30))) }), promptFile).prompts

const questions = new Map<string, Question[]>(packs.map(pack => [pack.id, pack.questions.map(question => ({ ...question, pack: pack.id }))]))

export const content: Content = {
  packs: packs.map(pack => ({ id: pack.id, title: pack.title, free: pack.id === FREE_PACK, categories: categoriesOf(pack) })),
  questions: packId => questions.get(packId) ?? [],
  prompts,
  award3: themeId => getTheme(themeId).copy.award3,
  games: gameContent,
}
