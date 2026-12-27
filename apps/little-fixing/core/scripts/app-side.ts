import type { OtherVillage } from '../src/rules/villages'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { everyPart } from '../src/rules/items'
import { village } from '../src/rules/village'
import { partsOf, villages } from '../src/rules/villages'
import { chapterStories } from '../src/story/chapters'
import { villageStories } from '../src/story/villages'

/**
 * What the app still has to draw and play for each village down the line, and for each chapter with a story of its own. The rules cannot import the app, so this only
 * reads its files and looks for the names in them. The app's own tests are what prove that each one is any good.
 */

const APP = join(import.meta.dirname, '../../app/src')

/** Something every one of them has: a file by its own name in this folder, or a folder of them. What has to be named in it, and what is missing when one is not. */
interface Expected {
  folder: string
  names: string[]
  is: string
  /** Where the app keeps a list of them, when that is not the folder’s own index. */
  listed?: string
}

/** A village or a chapter, by its id, and what it is called when something is missing. */
interface Told { id: string, name: string, needs: Expected[] }

/** Everything written in a file, or in every file of a folder. Nothing at all when there is neither. */
function wordsIn(path: string): string | null {
  if (existsSync(`${path}.ts`))
    return readFileSync(`${path}.ts`, 'utf8')
  return existsSync(path) ? readdirSync(path).map(name => readFileSync(join(path, name), 'utf8')).join('\n') : null
}

const isNamed = (words: string | null, name: string) => words !== null && new RegExp(`\\b${name}\\b`).test(words)

function villageNeeds(one: OtherVillage): Expected[] {
  const parts = partsOf(one)
  const shots = [...new Set(villageStories[one.id].finale.map(({ shot }) => shot))]
  return [
    { folder: 'world/places/villages', names: [...one.rooms, ...parts], is: 'picture, before and after' },
    { folder: 'world/art/icons/villages', names: parts, is: 'icon' },
    { folder: 'world/art/people/cast/villages', names: one.people, is: 'figure' },
    { folder: 'features/measuring/villages', names: parts, is: 'drawing to measure' },
    { folder: 'features/notebook/villages', names: [], is: 'drawing on the map' },
    { folder: 'features/finale/villages', names: shots, is: 'picture for the last scene' },
    ...one.gives.stall ? [{ folder: 'features/board/villages', names: [], is: 'picture of your stall' }] : [],
    { folder: 'lib/sound/villages', names: one.people, is: 'voice' },
  ]
}

/** The last thing in a chapter that is for somebody goes away with them, so there is never one to see. */
const isTakenAway = (id: string, part: string) => chapterStories[id]!.scenes.some(({ asks, isByHeart }) => asks === part && isByHeart)

/** The same for a chapter, which has no place of its own, and need not have anybody new or a last scene. */
function chapterNeeds(id: string): Expected[] {
  const { people, finale = [] } = chapterStories[id]!
  const jobs = village.extras.filter(({ set }) => set === id)
  const parts = jobs.map(part => part.id)
  // Most sizes look the way they do everywhere else: a bore is a bore.
  const drawn = wordsIn(join(APP, 'features/measuring/things'))
  const toMeasure = jobs.filter(({ sizes }) => sizes.some(({ name }) => !isNamed(drawn, name))).map(part => part.id)
  const newcomers = Object.keys(people)
  const shots = [...new Set(finale.map(({ shot }) => shot))]
  return [
    { folder: 'world/places', names: parts.filter(part => !isTakenAway(id, part)), is: 'picture, before and after' },
    { folder: 'world/art/icons', names: parts, is: 'icon' },
    { folder: 'features/measuring', names: toMeasure, is: 'drawing to measure', listed: 'features/measuring/things' },
    ...newcomers.length > 0 ? [{ folder: 'world/art/people/cast', names: newcomers.map(who => who.toLowerCase()), is: 'figure', listed: 'world/art/people/index' }] : [],
    ...shots.length > 0 ? [{ folder: 'features/finale', names: shots, is: 'picture for the last scene' }] : [],
  ]
}

export function checkTheApp(): string[] {
  const told: Told[] = [
    ...villages.map(one => ({ id: one.id, name: one.name, needs: villageNeeds(one) })),
    ...Object.entries(chapterStories).map(([id, { words }]) => ({ id, name: `The chapter “${words.name}”`, needs: chapterNeeds(id) })),
  ]
  return [
    ...theModels(),
    ...told.flatMap(one => theFiles(one).map(problem => `${one.name}: ${problem}`)),
    ...villages.flatMap(one => theStall(one).map(problem => `${one.name}: ${problem}`)),
    ...Object.values(chapterStories).flatMap(({ people }) => Object.keys(people)).filter(who => !isNamed(wordsIn(join(APP, 'lib/sound/people')), who)).map(who => `${who} has no voice in app/src/lib/sound/people.ts`),
  ]
}

/** A job that asks which way up is turned over on the mat, and nobody can turn over a plain peg. */
function theModels(): string[] {
  const models = ['models', 'models-away'].map(file => wordsIn(join(APP, `features/bench/way/${file}`)))
  return everyPart(village).filter(({ id, way }) => way && !models.some(words => isNamed(words, id))).map(({ id }) => `${id} has no model to turn over in app/src/features/bench/way/models.ts`)
}

function theFiles({ id, needs }: Told): string[] {
  return needs.flatMap(({ folder, names, is, listed = `${folder}/index` }) => {
    const words = wordsIn(join(APP, folder, id))
    if (words === null)
      return [`there is no ${is}, which goes in app/src/${folder}/${id}.ts`]
    return [
      ...names.filter(name => !isNamed(words, name)).map(name => `${name} has no ${is} in app/src/${folder}/${id}`),
      ...isNamed(wordsIn(join(APP, listed)), id) ? [] : [`app/src/${listed}.ts has no line for it`],
    ]
  })
}

/** The one thing about a village that is said somewhere every village shares. */
function theStall(one: OtherVillage): string[] {
  const file = 'features/board/stall-words'
  return !one.gives.stall || isNamed(wordsIn(join(APP, file)), one.id) ? [] : [`app/src/${file}.ts does not say what the stall there looks like`]
}
