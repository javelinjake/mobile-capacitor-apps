import type { SetUp } from '../src/rules/big-day-set-ups'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { setUps } from '../src/rules/big-day-set-ups'
import { bigDays } from '../src/rules/big-days'

/** What the app still has to draw, play and sound for each big day that has been started on. It only looks for the names. */

const APP = join(import.meta.dirname, '../../app/src')

/** Everything written in a file, or in every file under a folder. Nothing at all when there is neither. */
function wordsIn(path: string): string {
  if (!existsSync(path))
    return ''
  return statSync(path).isDirectory() ? readdirSync(path).map(name => wordsIn(join(path, name))).join('\n') : readFileSync(path, 'utf8')
}

const isNamed = (words: string, name: string) => new RegExp(`['"]${name}['"]`).test(words)

function missingFor(id: string, { things, prints, hasNoPage }: SetUp): string[] {
  const page = wordsIn(join(APP, 'features/big-days', id))
  const dressing = wordsIn(join(APP, 'world/big-days', `${id}.ts`))
  const lineIn = (file: string) => isNamed(wordsIn(join(APP, file)), id) ? [] : [`has no line in app/src/${file}`]
  return [
    ...hasNoPage
      ? []
      : [
          ...page ? [] : [`has no page: that goes in app/src/features/big-days/${id}/`],
          ...lineIn('features/big-days/pages.ts'),
          ...page && !page.includes('sound.play(') ? [`has a page with no sounds on it`] : [],
        ],
    ...dressing ? [] : [`has nothing painted for it: that goes in app/src/world/big-days/${id}.ts`],
    ...lineIn('world/big-days/index.ts'),
    ...dressing ? things.filter(thing => !isNamed(dressing, thing.id) && !dressing.includes(`-${thing.id}\``)).map(thing => `“${thing.id}” is not painted in app/src/world/big-days/${id}.ts`) : [],
    ...prints.filter(print => !isNamed(wordsIn(join(APP, 'world/art/icons/big-days.ts')), print.id)).map(print => `${print.id} has no icon in app/src/world/art/icons/big-days.ts`),
  ]
}

export function checkTheAppOnBigDays(): string[] {
  return bigDays.flatMap(({ id, name }) => setUps[id] ? missingFor(id, setUps[id]).map(problem => `${name}: ${problem}`) : [])
}
