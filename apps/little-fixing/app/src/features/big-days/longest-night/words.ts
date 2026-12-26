import type { Line, RoomId, Who } from '@ld/little-fixing-core'
import { bigDayWords, inASentence, rooms } from '@ld/little-fixing-core'

/** What the page of the Longest Night says itself. What everybody else says is in `core/src/story/big-days`. */

export const TITLE = 'The Longest Night'

const also = () => bigDayWords['longest-night']!.also!
export const says = ({ who, words }: Line) => who ? `${who}: ${words}` : words

/** Somebody’s one thing, as they said it. */
export const theirWords = (who: Who, words: string) => `${who}: ${words}`

export function beginning(isYours: boolean) {
  return isYours
    ? 'Twenty jam jars, and none of them lit. You’re holding your star, and everybody’s holding the ladder.'
    : 'Twenty jam jars, and none of them lit. You’re holding a lobster, and everybody’s holding the ladder.'
}
export const onTheTop = (isYours: boolean) => says(also()[isYours ? 'star' : 'lobster']![0]!)

/** Coming back to it half way round. */
export function comeBack(out: number): string {
  return out === 0
    ? 'That’s everybody who’s out tonight. There’s only the last few to light, and then there’s the rest of the evening.'
    : 'Tap a lamp that’s lit, and you can hear again what they said. The others are all out there somewhere.'
}

export const notYet = (who: Who, room: RoomId) => `${who}’s isn’t lit yet. ${who} is out there tonight: ${inASentence(rooms[room].name)}.`
export const TURNED_ROUND = 'There’s a name on this one, but the label’s turned round. It’s somebody you haven’t met.'
export const goneHome = (who: Who) => `${who}’s isn’t lit yet. It will be.`

export function count(lit: number, out: number): string {
  const [are, more] = [lit === 1 ? 'One lamp is lit.' : `${lit} lamps are lit.`, out === 1 ? 'There’s one person left to hear.' : `There are ${out} people left to hear.`]
  return out === 0 ? `${are} You’ve heard them all.` : `${are} ${more}`
}

/** What is said as it ends, one press at a time. The first of them is by the tree, whichever it is. */
export function ending(isLit: boolean, going: number): string[] {
  const some = `There are ${going} things out there that work, and didn’t. Somebody’s stood a lamp by every one of them.`
  const mended = going === 0 ? [] : [going === 1 ? 'There’s one thing out there that works, and didn’t. Somebody’s stood a lamp by it.' : some]
  const lines = also()[isLit ? 'lit' : 'under']!.map(says)
  return [...lines.slice(0, -1), ...mended, ...lines.slice(-1)]
}

export const lampWords = (who: Who, look: 'lit' | 'dark' | 'somebody' | 'nobody') => look === 'lit' ? `${who}’s lamp, lit` : look === 'dark' ? `${who}’s lamp, not lit yet` : 'A lamp with its label turned round'

/** What there is to see, for somebody who cannot. */
export function treeWords(top: 'star' | 'lobster' | null, lit: readonly Who[]): string {
  const crown = top === null ? 'with nothing on the top of it yet' : top === 'star' ? 'with the star you printed on the top' : 'with Dov’s red lobster on the top'
  const lamps = lit.length === 0 ? 'None of its twenty lamps is lit.' : lit.length === 20 ? 'All twenty of its lamps are lit.' : `${lit.length} of its twenty lamps ${lit.length === 1 ? 'is' : 'are'} lit: ${lit.join(', ')}.`
  return `The big tree on the high street, in the dark, ${crown}. ${lamps}`
}
export const hillWords = (isGoingRound: boolean) => `The whole village from the top of the hill, in the dark, with a small light by everything you ever mended, and the backs of everybody you know. ${isGoingRound ? 'The lighthouse is lit, and its light goes slowly round, over the sea and back over all of you.' : 'Down past the harbour is the lighthouse.'}`

/** The most there will ever be to say, so that there is always room for it. */
export function longestWith(said: readonly string[]): string {
  return [comeBack(0), comeBack(1), ...said, ...Object.values(also()).flat().map(says)].reduce((one, other) => other.length > one.length ? other : one)
}
