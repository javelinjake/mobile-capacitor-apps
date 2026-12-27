import type { EggKind, HiddenEgg, PlaceId } from '../src/games/egg-hunt'
import type { Save } from '../src/rules/types'
import { boxOf, howHard, KINDS, PLACES, seekersFor } from '../src/games/egg-hunt'

/** The box as twelve eggs in a row. */
export function eggsIn(brought: string | null): EggKind[] {
  const box = boxOf(brought)
  return KINDS.flatMap(kind => Array.from({ length: box[kind] ?? 0 }, () => kind))
}

/**
 * Where somebody who listened would hide them: three for each, where that one looks and nobody else would, and none of them
 * too hard. The bouncy ones are for whoever goes first, because after that there is no saying where they are. Whatever is
 * over goes anywhere that is not in plain sight.
 */
export function hiddenWell(save: Pick<Save, 'seed' | 'day' | 'seen'>, brought: string | null): HiddenEgg[] {
  const box = eggsIn(brought)
  const hidden: HiddenEgg[] = []
  function hide(among: readonly EggKind[], places: readonly PlaceId[], hardest: number) {
    const free = places.filter(id => !hidden.some(({ place }) => place === id))
    const [egg] = free.flatMap(place => among.map(kind => ({ kind, place }))).filter(one => howHard(one) > 1 && howHard(one) <= hardest)
    if (egg) {
      hidden.push(egg)
      box.splice(box.indexOf(egg.kind), 1)
    }
  }
  const [first, ...others] = seekersFor(save)
  const placesOf = (where: string) => PLACES.filter(place => place.where === where).map(({ id }) => id)
  for (const { where, reach } of [...others, ...others, ...others])
    hide(box.filter(kind => kind !== 'bouncy'), placesOf(where), reach)
  for (let each = 0; each < 3; each++)
    hide(box.toSorted((one, other) => Number(other === 'bouncy') - Number(one === 'bouncy')), placesOf(first!.where), first!.reach)
  while (box.length > 0)
    hide(box, PLACES.map(({ id }) => id), 4)
  return hidden
}
