import type { eggGame, Who } from '@ld/little-fixing-core'

/** The looking, as one thing after another: somebody sets off, comes to a few eggs, and comes back. */

type HiddenEgg = eggGame.HiddenEgg

export type Step = { who: Who, turn: number, out: readonly HiddenEgg[], /** Found by each of the three, so far. */ counts: readonly number[] } & (
  | { type: 'sets', where: eggGame.Where, /** Where a bouncy one has got to, if one has gone anywhere. */ moved: string | null }
  | { type: 'stop', egg: HiddenEgg, isFound: boolean, /** Which it is of the ones they found, or of the ones they did not. */ nth: number }
  | { type: 'old', egg: HiddenEgg }
  | { type: 'back', found: number, /** How many of them you saw. */ shown: number }
)

const isIn = (eggs: readonly HiddenEgg[], { place }: HiddenEgg) => eggs.some(egg => egg.place === place)

export function stepsOf({ turns, old }: eggGame.Hunt, seekers: readonly eggGame.Seeker[]): Step[] {
  let counts = turns.map(() => 0)
  const count = (turn: number, found: number) => counts.map((before, index) => index === turn ? found : before)
  return turns.flatMap(({ who, out, finds, stops }, turn): Step[] => {
    const before = turns[turn - 1]
    const stayed = before ? before.out.filter(egg => !isIn(before.finds, egg)) : out
    const moved = out.find(egg => !isIn(stayed, egg))?.place ?? null
    let still = out
    const steps: Step[] = [{ type: 'sets', who, turn, out, counts, where: seekers[turn]!.where, moved }]
    stops.forEach(({ isFound, ...egg }, index) => {
      if (isFound) {
        still = still.filter(one => one.place !== egg.place)
        counts = count(turn, counts[turn]! + 1)
      }
      steps.push({ type: 'stop', who, turn, out: still, counts, egg, isFound, nth: stops.slice(0, index).filter(stop => stop.isFound === isFound).length })
    })
    if (old && turn === turns.length - 1)
      steps.push({ type: 'old', who, turn, out: still, counts, egg: old })
    const shown = counts[turn]!
    counts = count(turn, finds.length)
    steps.push({ type: 'back', who, turn, out: out.filter(egg => !isIn(finds, egg)), counts, found: finds.length, shown })
    return steps
  })
}
