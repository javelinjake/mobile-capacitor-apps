import type { Village } from '../../rules/types'
import type { OtherVillage } from '../../rules/villages'
import type { AppFiles } from './files'
import { everyPart } from '../../rules/items'
import { village as wholeVillage } from '../../rules/village'
import { partsOf, villages } from '../../rules/villages'
import { chapterStories } from '../../story/chapters'
import { villageStories } from '../../story/villages'
import { bigDaysInTheApp } from './big-days'
import { isNamed, wordsIn } from './files'
import { questsInTheApp } from './quests'
import { iconsMissing, sizesMissing } from './things'

/**
 * What the app still has to draw and play for everything in the rules: a side quest, a village down the line, a chapter
 * with a story of its own, a big day, and an icon for each thing there is. The rules cannot import the app, so this is
 * handed its files and looks for the names in them. `pnpm check` reads them off the disk, and so does one of the app’s own
 * tests, so nothing goes out with a hole in it. The app’s other tests are what prove that each one is any good.
 */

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
function chapterNeeds(files: AppFiles, village: Village, id: string): Expected[] {
  const { people, finale = [] } = chapterStories[id]!
  const jobs = village.extras.filter(({ set }) => set === id)
  const parts = jobs.map(part => part.id)
  // Most sizes look the way they do everywhere else: a bore is a bore.
  const drawn = wordsIn(files, 'features/measuring/things')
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

/** Everything missing from the app, a line for each, in plain words. */
export function checkTheApp(files: AppFiles, village: Village = wholeVillage): string[] {
  const told: Told[] = [
    ...villages.map(one => ({ id: one.id, name: one.name, needs: villageNeeds(one) })),
    ...Object.entries(chapterStories).map(([id, { words }]) => ({ id, name: `The chapter “${words.name}”`, needs: chapterNeeds(files, village, id) })),
  ]
  return [
    ...iconsMissing(files, village),
    ...sizesMissing(files, village),
    ...theModels(files, village),
    ...questsInTheApp(files, village),
    ...told.flatMap(one => theFiles(files, one).map(problem => `${one.name}: ${problem}`)),
    ...villages.flatMap(one => theStall(files, one).map(problem => `${one.name}: ${problem}`)),
    ...Object.values(chapterStories).flatMap(({ people }) => Object.keys(people)).filter(who => !isNamed(wordsIn(files, 'lib/sound/people'), who)).map(who => `${who} has no voice in app/src/lib/sound/people.ts`),
    ...bigDaysInTheApp(files),
  ]
}

/** A job that asks which way up is turned over on the mat, and nobody can turn over a plain peg. */
function theModels(files: AppFiles, village: Village): string[] {
  const models = ['models', 'models-away'].map(file => wordsIn(files, `features/bench/way/${file}`))
  return everyPart(village).filter(({ id, way }) => way && !models.some(words => isNamed(words, id))).map(({ id }) => `${id} has no model to turn over in app/src/features/bench/way/models.ts`)
}

function theFiles(files: AppFiles, { id, needs }: Told): string[] {
  return needs.flatMap(({ folder, names, is, listed = `${folder}/index` }) => {
    const words = wordsIn(files, `${folder}/${id}`)
    if (words === null)
      return [`there is no ${is}, which goes in app/src/${folder}/${id}.ts`]
    return [
      ...names.filter(name => !isNamed(words, name)).map(name => `${name} has no ${is} in app/src/${folder}/${id}`),
      ...isNamed(wordsIn(files, listed), id) ? [] : [`app/src/${listed}.ts has no line for it`],
    ]
  })
}

/** The one thing about a village that is said somewhere every village shares. */
function theStall(files: AppFiles, one: OtherVillage): string[] {
  const file = 'features/board/stall-words'
  return !one.gives.stall || isNamed(wordsIn(files, file), one.id) ? [] : [`app/src/${file}.ts does not say what the stall there looks like`]
}
