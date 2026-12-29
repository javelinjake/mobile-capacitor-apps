import type { SetUp } from '../../rules/big-day-set-ups'
import type { AppFiles } from './files'
import { setUps } from '../../rules/big-day-set-ups'
import { bigDays } from '../../rules/big-days'
import { wordsIn } from './files'

/** What the app still has to draw, play and sound for each big day that has been started on. It only looks for the names. */

const isNamed = (words: string | null, name: string) => words !== null && new RegExp(`['"]${name}['"]`).test(words)

function missingFor(files: AppFiles, id: string, { things, prints, hasNoPage }: SetUp): string[] {
  const page = wordsIn(files, `features/big-days/${id}`)
  const dressing = wordsIn(files, `world/big-days/${id}`)
  const lineIn = (file: string) => isNamed(wordsIn(files, file), id) ? [] : [`has no line in app/src/${file}`]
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
    ...prints.filter(print => !isNamed(wordsIn(files, 'world/art/icons/big-days'), print.id)).map(print => `${print.id} has no icon in app/src/world/art/icons/big-days.ts`),
  ]
}

export function bigDaysInTheApp(files: AppFiles): string[] {
  return bigDays.flatMap(({ id, name }) => setUps[id] ? missingFor(files, id, setUps[id]).map(problem => `${name}: ${problem}`) : [])
}
