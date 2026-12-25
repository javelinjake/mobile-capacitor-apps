import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { partsOf, villages } from '../src/rules/villages'
import { villageStories } from '../src/story/villages'

/**
 * What the app still has to draw and play for each village down the line. The rules cannot import the app, so this only
 * reads its files and looks for the names in them. The app's own tests are what prove that each one is any good.
 */

const APP = join(import.meta.dirname, '../../app/src')

/** A file that every village has one of, what has to be named in it, and what is missing when one is not. */
interface Expected {
  file: string
  names: string[]
  is: string
}

function expected(id: string, parts: string[], people: string[], rooms: string[], shots: string[]): Expected[] {
  return [
    { file: `world/places/villages/${id}.ts`, names: [...rooms, ...parts], is: 'picture, before and after' },
    { file: `world/art/icons/villages/${id}.ts`, names: parts, is: 'icon' },
    { file: `world/art/people/cast/villages/${id}.ts`, names: people, is: 'figure' },
    { file: `features/measuring/villages/${id}.ts`, names: parts, is: 'drawing to measure' },
    { file: `features/finale/villages/${id}.ts`, names: shots, is: 'picture for the last scene' },
    { file: `lib/sound/villages/${id}.ts`, names: people, is: 'voice' },
  ]
}

export function checkTheApp(): string[] {
  return villages.flatMap((one) => {
    const shots = [...new Set(villageStories[one.id].finale.map(({ shot }) => shot))]
    return expected(one.id, partsOf(one), one.people, one.rooms, shots).flatMap(({ file, names, is }) => {
      const path = join(APP, file)
      if (!existsSync(path))
        return [`${one.name}: there is no app/src/${file}`]
      const words = readFileSync(path, 'utf8')
      return names.filter(name => !new RegExp(`\\b${name}\\b`).test(words)).map(name => `${one.name}: ${name} has no ${is} in app/src/${file}`)
    })
  })
}
