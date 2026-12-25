import type { Who } from '../rules/types'

/** Who carries each piece of the lens gear up the lighthouse with you, in order, and what they say on the stairs. */
export const onTheStairs: readonly [who: Who, words: string][] = [
  ['Bex', 'I used to count these stairs. A hundred and nineteen. I never said why.'],
  ['Len', 'I’ll take the heavy end. There isn’t a heavy end? I’ll take that one.'],
  ['Pat', 'If I drop this it’ll be the talk of the village. I’d be doing the talking.'],
  ['Olwen', 'Balance it. Hips, not arms. I once carried a horse up a ladder. Wooden one.'],
  ['Arthur', 'Mind the gap. There’s no gap. Mind it anyway.'],
  ['Wren', 'Is this bit teeth? It’s teeth. I’m carrying teeth.'],
  ['Noor', 'The regulations say one person per stair. I have decided not to look.'],
  ['Ida', 'Slowly. No, slower. I’ve waited this long, and so has it.'],
]

/** Who has the other end, by how many pieces are in already. Nobody once they all are. */
export function whoCarries(pieces: number): Who | null {
  return onTheStairs[pieces]?.[0] ?? null
}
