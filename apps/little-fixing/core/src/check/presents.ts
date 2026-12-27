import type { FinishId, Village } from '../rules/types'
import { THINGS } from '../games/apart'
import { rooms } from '../places/rooms'
import { FINISHES_ARE } from '../rules/finishes'
import { houseSteps } from '../rules/sets'
import { villages } from '../rules/villages'
import { designWords } from '../story/designs'
import { presentWords } from '../story/presents'

/** Checks that every drawing can be come by, printed and given to somebody, and that what each person lets slip points at one of them. */

/** What in a hint says which it is. */
const POINTS_AT: Record<string, string[]> = {
  'toast-rack': ['toast'],
  'little-lamp': ['lamp', 'big light'],
  'dancing-bird': ['bird', 'dance'],
  'walking-mouse': ['mouse'],
  'egg-timer': ['egg', 'ping'],
  'tea-spoon': ['spoon', 'stir'],
  'tiny-tram': ['the number 12', 'tram'],
  'biscuit-tin-lock': ['lock', 'biscuits'],
  'toy-boat': ['boat in the bath'],
  'glasses-stand': ['glasses'],
  'rubber-chicken': ['poultry', 'chicken'],
  'bee': ['bees', 'bee'],
  'lighthouse-night-light': ['lighthouse'],
  'door-key-ring': ['key'],
  'postcard-holder': ['postcards'],
  'counting-frog': ['counting', 'frog'],
  'rocking-horse': ['horses', 'gallopers'],
  'fold-up-boat': ['boat that folds'],
  'second-place-cup': ['cup', 'second'],
  'giant-paper-clip': ['clip'],
}
/** Drawings that come from a village down the line that is not built yet. Take one out of here when its village is. */
const STILL_TO_COME = ['counting-frog', 'fold-up-boat']
const LOOKS_LIKE: Record<FinishId, string[]> = {
  silk: ['shiny'],
  wood: ['wood', 'wooden'],
  glow: ['dark'],
  beach: ['the beach', 'speckled'],
}

function pointedAt<Id extends string>(points: Partial<Record<Id, string[]>>, words: string): Id[] {
  return (Object.entries(points) as [Id, string[]][])
    .filter(([, all]) => new RegExp(`\\b(?:${all.join('|')})\\b`).test(words.toLowerCase()))
    .map(([id]) => id)
}

/** Which drawing a hint is about, and what it should be in. There should be one of the first, and one or none of the second. */
export const hintsAt = (hint: string): { designs: string[], finishes: FinishId[] } => ({ designs: pointedAt(POINTS_AT, hint), finishes: pointedAt(LOOKS_LIKE, hint) })

export function checkPresents(village: Village): string[] {
  const { designs, presents, parts } = village
  const known = designs.map(({ id }) => id)
  const wants = Object.entries(presents.wants)
  const given = [
    ...THINGS.map(({ design }) => design),
    ...houseSteps.flatMap(({ designs: inTheTin = [] }) => inTheTin),
    ...villages.flatMap(({ gives }) => gives.design ? [gives.design] : []),
  ]
  // One of these with no drawing behind it is said with the rest of what is wrong with that side quest.
  const canBeHad = [...given, ...village.quests.list.flatMap(({ gives }) => 'design' in gives ? [gives.design] : [])]
  return [
    ...[...new Set(given)].filter(id => !known.includes(id)).map(id => `there is no drawing called “${id}” in designs.json, and something gives you one`),
    ...known.filter(id => canBeHad.includes(id) === STILL_TO_COME.includes(id)).map(id => canBeHad.includes(id) ? `${id} has somebody to give it to you now, so take it out of STILL_TO_COME` : `nothing gives you the drawing of ${id}`),
    ...known.filter(id => !designWords[id]).map(id => `${id} has no words in story/designs.ts`),
    ...known.filter(id => wants.filter(([, wish]) => wish.design === id).length !== 1).map(id => `${id} should be what exactly one person would love`),
    ...[...new Set(parts.map(({ who }) => who))].filter(who => !presents.wants[who]).map(who => `there is nothing ${who} would love`),
    ...wants.flatMap(([who, { design, in: finish }]) => {
      const words = presentWords[who as keyof typeof presentWords]
      if (!words)
        return [`${who} has nothing to say about presents`]
      const hint = hintsAt(words.hint)
      const thing = rooms[words.stands.room].things.find(({ id }) => id === words.stands.on)
      return [
        ...hint.designs.join() === design ? [] : [`${who} lets slip “${words.hint}”, which points at ${hint.designs.join(' and ') || 'nothing'}, and should be ${design}`],
        ...hint.finishes.join() === (finish ?? '') ? [] : [`${who} lets slip “${words.hint}”, which points at ${hint.finishes.join(' and ') || 'no finish'}, and should be ${finish ?? 'any'}`],
        ...finish && designs.find(({ id }) => id === design)?.plastic !== FINISHES_ARE ? [`${who} wants ${design} in ${finish}, and it cannot be made in one`] : [],
        ...thing?.use.kind === 'look' && !thing.when ? [] : [`${who} has nowhere to put ${design}: “${words.stands.on}” is not always there to look at`],
      ]
    }),
  ]
}
