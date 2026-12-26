import { apart, breakCalled, kerbWords } from '@ld/little-fixing-core'

/** What the page says while you are at it. The words themselves are in the core, where they are measured. */

const { creaks, notYetOut, TAP_ONE, BACK_TO_IT, ALL_OUT } = kerbWords
const each = (all: readonly string[]) => [...new Set(all)]

export const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** Why it will not come. */
export function heldWords(thing: apart.Thing, pulls: apart.Pulls, id: string): string {
  const first = apart.takeFirst(thing, pulls, id).map(({ name }) => name)
  if (id === apart.FAILED)
    return notYetOut(first[0]!)
  const stuck = thing.pieces.find(piece => piece.id === id)?.stuck
  return creaks(apart.onTopOf(thing, pulls, id).map(({ name }) => name), first, stuck)
}

/** Everything this one will ever have to say while it is being taken apart, so there is always room for it. */
export function saidOf(thing: apart.Thing): string[] {
  const names = thing.pieces.map(({ name }) => name)
  return each([
    TAP_ONE,
    BACK_TO_IT,
    ALL_OUT,
    ...names.flatMap(name => [creaks([name], []), creaks(['something'], [name]), notYetOut(name)]),
    ...thing.pieces.flatMap(({ says, stuck }) => [...says, creaks([], [], stuck)]),
  ])
}

/** And everything under the glass, from being asked to being told, so the glass stays where it is and as big as it is. */
export function saidOfWhy(thing: apart.Thing): string[] {
  return each([kerbWords.askWhy(thing), ...Object.values(kerbWords.notThat), kerbWords.rightAnswer(thing, breakCalled(thing.failed.how).name)])
}
