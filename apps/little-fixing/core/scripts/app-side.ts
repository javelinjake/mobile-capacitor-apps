import type { OtherVillage } from '../src/rules/villages'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { partsOf, villages } from '../src/rules/villages'
import { villageStories } from '../src/story/villages'

/**
 * What the app still has to draw and play for each village down the line. The rules cannot import the app, so this only
 * reads its files and looks for the names in them. The app's own tests are what prove that each one is any good.
 */

const APP = join(import.meta.dirname, '../../app/src')

/** Something every village has one of: a file by its own name in this folder, or a folder of them. What has to be named in it, and what is missing when one is not. */
interface Expected {
  folder: string
  names: string[]
  is: string
}

function expected(one: OtherVillage): Expected[] {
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

/** Everything written in a file, or in every file of a folder. Nothing at all when there is neither. */
function wordsIn(path: string): string | null {
  if (existsSync(`${path}.ts`))
    return readFileSync(`${path}.ts`, 'utf8')
  return existsSync(path) ? readdirSync(path).map(name => readFileSync(join(path, name), 'utf8')).join('\n') : null
}

const isNamed = (words: string | null, name: string) => words !== null && new RegExp(`\\b${name}\\b`).test(words)

export function checkTheApp(): string[] {
  return villages.flatMap(one => [...theFiles(one), ...theStall(one)].map(problem => `${one.name}: ${problem}`))
}

function theFiles(one: OtherVillage): string[] {
  return expected(one).flatMap(({ folder, names, is }) => {
    const words = wordsIn(join(APP, folder, one.id))
    if (words === null)
      return [`there is no ${is}, which goes in app/src/${folder}/${one.id}.ts`]
    return [
      ...names.filter(name => !isNamed(words, name)).map(name => `${name} has no ${is} in app/src/${folder}/${one.id}`),
      ...isNamed(wordsIn(join(APP, folder, 'index')), one.id) ? [] : [`app/src/${folder}/index.ts has no line for it`],
    ]
  })
}

/** The one thing about a village that is said somewhere every village shares. */
function theStall(one: OtherVillage): string[] {
  const file = 'features/board/stall-words'
  return !one.gives.stall || isNamed(wordsIn(join(APP, file)), one.id) ? [] : [`app/src/${file}.ts does not say what the stall there looks like`]
}
