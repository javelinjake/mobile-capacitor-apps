import type { Village } from '../../rules/types'
import type { AppFiles } from './files'
import { ODD_TIN } from '../../daily/numbers'
import { THINGS } from '../../games/apart'
import { DUCKS } from '../../games/ducks'
import { bits, finds } from '../../rules/beach'
import { gifts } from '../../rules/far-gifts'
import { everyPart } from '../../rules/items'
import { planPieces } from '../../rules/plan-list'
import { isListed, wordsIn } from './files'

/** What everything in the game needs from the app, whichever part of the game it belongs to: a small picture of it, and what the callipers close on. */

/** Everything you can make, buy, find or be handed. What you make for a big day is looked for with the rest of that day, and the spools are all one drawing in different colours. */
export function thingsWithAnIcon(village: Village): string[] {
  const { everyday, designs, gear } = village
  return [
    ...[...everyPart(village), ...everyday, ...designs, ...gear, ODD_TIN, ...DUCKS, ...bits, ...finds, ...planPieces, ...gifts].map(({ id }) => id),
    ...THINGS.map(({ id }) => `apart-${id}`),
  ]
}

export function iconsMissing(files: AppFiles, village: Village): string[] {
  const drawn = wordsIn(files, 'world/art/icons')
  return thingsWithAnIcon(village).filter(id => !isListed(drawn, id)).map(id => `“${id}” has no icon: that goes in app/src/world/art/icons/, twelve letters by twelve`)
}

/** A size looks the way it always does (a bore is a bore), unless a job has one of its own. A size nobody has drawn is a plain grey block. */
export function sizesMissing(files: AppFiles, village: Village): string[] {
  const drawn = wordsIn(files, 'features/measuring')
  return everyPart(village).flatMap(({ id, name, sizes }) => sizes.filter(size => !isListed(drawn, size.name) && !isListed(drawn, `${id} ${size.name}`)).map(size => `${name}: nobody has drawn its “${size.name}”, which goes in app/src/features/measuring/things.ts as '${id} ${size.name}'`))
}
