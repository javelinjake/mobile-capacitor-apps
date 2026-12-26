import type { Grip, InCase, Over, Pond, Prize, PrizeKind, WhySlipped } from '@ld/little-fixing-core'
import { duckCalled, fromTheHook, prizeGoes, TRIES, village } from '@ld/little-fixing-core'

/** Everything the pages of the two games say. What Olwen and Mr Cole say about them is in the story. */

/** What a prize is, in a few words. */
export function prizeIs(prize: Prize): string {
  switch (prize.kind) {
    case 'duck': return `${duckCalled(prize.duck).name}, ${duckCalled(prize.duck).looksLike}`
    case 'egg': return 'a dragon egg'
    case 'finish': return `a small spool of ${village.finishes.find(({ id }) => id === prize.finish)!.name}`
    case 'card': return 'a card with a job on it'
  }
}
const capital = (words: string) => words[0]!.toUpperCase() + words.slice(1)

/** What you have won, and where it has gone. */
const youWon = (prize: Prize) => prize.kind === 'egg' ? prizeGoes.egg : `${capital(prizeIs(prize))}. ${prizeGoes[prize.kind]}`

const TRIES_LEFT = ['', 'One try left.', 'Two tries left.', 'Three tries left.'] as const
export const triesWords = (left: number) => TRIES_LEFT[left] ?? ''

/** Hook a duck. */
export const POND_TITLE = 'Hook a duck'
/** What each number is called, on the list beside the pond. */
export const PRIZE_NAMES: Record<PrizeKind, string> = { duck: 'A duck', egg: 'An egg', finish: 'A spool', card: 'A job' }

/** Somewhere on the water, as you would point at it. */
function whereabouts(far: number): string {
  const side = far > 0 ? 'on the right' : 'on the left'
  const out = Math.abs(far)
  if (out < 0.07)
    return 'right at the front'
  if (out < 0.19)
    return `at the front, ${side}`
  if (out < 0.31)
    return side
  return out < 0.43 ? `at the back, ${side}` : 'right at the back'
}

const pondWon = (number: number, prize: Prize) => `Number ${number}! ${youWon(prize)}`
const MISSED = { early: 'Too soon. That one was still on her way.', late: 'Too late. That one had just gone by.' } as const

/** `isUp` once a duck that is on the hook has come up and been turned over. What is underneath is not given away before that. */
export function pondSaying(pond: Pond, left: number, isUp: boolean): string {
  const { ducks, caught, isHeld, over, missed } = pond
  if (caught !== null)
    return isUp ? pondWon(ducks[caught]!.number, ducks[caught]!.prize) : 'Got one! Up it comes.'
  if (left === 0)
    return `${MISSED[missed ?? 'late']} That was the last try. They’ll be back tomorrow.`
  if (isHeld)
    return `The hook’s over duck ${over + 1} of ${ducks.length}, ${whereabouts(fromTheHook(pond, over))}. Pick any one you like.`
  if (missed)
    return `${MISSED[missed]} ${triesWords(left)}`
  return left < TRIES['hook-a-duck']
    ? `Lower the hook when a ring comes under it. ${triesWords(left)}`
    : 'Lower the hook when a ring comes under it. The number underneath is your prize.'
}

/** Kept clear for the longest of them, so the pond never changes size. */
const LONGEST_DUCK = 'duck-swan'
export const LONGEST_POND = pondWon(1, { kind: 'duck', duck: LONGEST_DUCK })

/** The claw. */
export const CLAW_TITLE = 'The claw'

/** Along from the chute, and back from the glass, in words. */
const ROWS = ['at the front', 'in the middle row', 'at the back'] as const
export const placeIn = ({ across, back }: Over) => `${across === 0 ? 'by the chute' : `${across} along`}, ${ROWS[back]}`

/** What a thing in the case is, for the list of them. */
export const thingIs = ({ prize }: Pick<InCase, 'prize'>) => prize ? prizeIs(prize) : 'the bear'

/** Why it let go, when that is something you could do about it, and only when it is true. */
const SLIPPED: Record<WhySlipped, string> = {
  edge: 'It only had it by the edge, and it slipped. The middle would have held. Another go tomorrow.',
  finger: 'It had it, and it slipped. A neater finger would have held on. You can always print another.',
  luck: 'It had it. It really had it. Then it slipped. There’s another go tomorrow.',
}

/** What has become of it: `start` is before you have touched anything. */
export type ClawSaying = 'start' | 'going' | 'floor' | 'bear' | 'won' | WhySlipped | null

export function clawSaying(came: ClawSaying, over: Over, under: { thing: InCase, isMiddle: boolean } | null): string {
  switch (came) {
    case 'start': return 'Slide it over something you like, and drop it. You get one go a day.'
    case 'going': return 'Down it goes.'
    case 'floor': return 'It’s picked up some air, and put it down again. That wasn’t a go. Have another.'
    case 'bear': return 'It lifted the bear, had a look at him, and put him back. That wasn’t a go.'
    case 'won': return `It held on! ${under?.thing.prize ? youWon(under.thing.prize) : ''}`
    case 'edge':
    case 'finger':
    case 'luck': return SLIPPED[came]
  }
  if (!under)
    return `Over bare floor, ${placeIn(over)}.`
  if (!under.thing.prize)
    return 'Over the bear. He isn’t a prize. He lives here.'
  return under.isMiddle ? `Over ${prizeIs(under.thing.prize)}. Right in the middle.` : `Over the edge of ${prizeIs(under.thing.prize)}. The middle holds better.`
}
const FROM_THE_CHUTE: Over = { across: 0, back: 0 }
export const LONGEST_CLAW = clawSaying('won', FROM_THE_CHUTE, { thing: { ...FROM_THE_CHUTE, prize: { kind: 'duck', duck: LONGEST_DUCK } }, isMiddle: true })

/** How well it is going to hold on, said while there is still something to be done about it. */
export const GRIPS: Record<Grip, string> = {
  neat: 'Your finger went in neatly. It holds on to nearly anything.',
  fine: 'Your finger fits. It holds on most of the time.',
  poor: 'Your finger’s not quite right. It holds on when it feels like it.',
}
export const LONGEST_GRIP = Object.values(GRIPS).reduce((longest, words) => words.length > longest.length ? words : longest)
