import type { Knack, ShapeState, Shown } from '@ld/little-fixing-core'
import type { Stroke } from './plan'
import { clueAloud, howItFits, partWords, rowsAloud, shownOf, wrongAloud } from '@ld/little-fixing-core'

/** Everything the page for drawing something says. */

export const titleFor = (part: string) => `Draw ${partWords[part]!.carry}`

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

const bigger = (times: number) => times === 2 ? 'twice' : `${times} times`

/** What you have to go on, and what to do with it. */
function goOn(shown: Shown): string {
  switch (shown.kind) {
    case 'half': return shown.other === 'mirrored'
      ? 'Half of it’s still there. The other half was the same, like in a mirror.'
      : 'Half of it’s still there. The other end was the same, turned right round.'
    case 'photograph': return `${capital(shown.beside)} is ${shown.inPhoto} ${shown.inPhoto === 1 ? 'square' : 'squares'} long in the photo, and ${shown.really} really. So it’s all ${bigger(shown.really / shown.inPhoto)} as big.`
    case 'smudged': return `It’s ${shown.whole} squares ${shown.runs === 'across' ? 'long' : 'high'}, all together. One number’s gone. The rest will tell you.`
  }
}

/** Said before you have touched it, by how well you know it. */
const LIGHTS: Record<Exclude<Knack, 'learning'>, string> = {
  new: 'Drag over the squares that are lit. That’s just this once, to show you.',
  hint: 'You’ve a feel for this now. There’s something to do in each row that’s lit.',
  usual: 'You know how this goes. Or there’s something to do in each row that’s lit.',
}

export type Saying = 'before' | 'drawing' | 'held-up'
const STICKS_OUT = 'That many, and a bit would stick out.'
const WILL_GO = 'It’d go in like that.'

/** While you go from one corner to the other, how big it is so far, so that nobody has to count under their own thumb. */
function sizeOf({ from, to, isThere, isByKey }: Stroke): string {
  const size = `${Math.abs(from.across - to.across) + 1} across and ${Math.abs(from.down - to.down) + 1} down`
  return `${isThere ? size : `Rubbing out ${size}`}.${isByKey ? ' Press again at the other corner.' : ''}`
}

export function sayingFor(saying: Saying, knack: Knack, { drawing, wrong }: Pick<ShapeState, 'drawing' | 'wrong'>, stroke: Stroke | null): string {
  if (stroke)
    return sizeOf(stroke)
  if (saying === 'held-up' && wrong !== null)
    return `${wrongAloud({ wrong })} ${wrong === 0 ? '' : howItFits(wrong) === 'fine' ? WILL_GO : STICKS_OUT}`.trim()
  return saying === 'before' && knack !== 'learning' ? LIGHTS[knack] : goOn(shownOf(drawing))
}

/** The longest thing it can say about this one, for the room that is kept. */
export function longestFor({ drawing }: Pick<ShapeState, 'drawing'>): string {
  return [...Object.values(LIGHTS), goOn(shownOf(drawing)), `${wrongAloud({ wrong: 88 })} ${STICKS_OUT}`]
    .reduce((longest, words) => words.length > longest.length ? words : longest)
}

/** For anybody who cannot see it: what there is to go on, and then what you have drawn, a row at a time. */
export const clueWords = ({ drawing }: Pick<ShapeState, 'drawing'>): string => clueAloud(drawing).join(' ')
export const drawnWords = ({ rows }: Pick<ShapeState, 'rows'>): string => rowsAloud(rows).join(' ')
