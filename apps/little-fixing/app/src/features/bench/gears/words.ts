import type { Cog, GearsState, Knack } from '@ld/little-fixing-core'
import { boardAloud, isAt, mesh, pegAloud, tooCloseAloud, touchingAloud, turningAloud } from '@ld/little-fixing-core'
import { joinedUp } from './train'

/** Everything the page for gears says. */

export const TITLE = 'Join up the gears'

/** The last thing you did, or that would not go. */
export type Did
  = | { did: 'nothing' | 'pick-up' | 'put-back' | 'press-a-bare-peg' | 'turn' | 'ask' }
    | { did: 'put', gear: Cog }
    | { did: 'too-close', other: Cog }

const PICKED_UP = 'Now put it on a peg. Its teeth have to just touch the next one’s.'
const BARE_PEG = 'Pick up a gear first, and then a peg.'
const TOO_CLOSE = 'It won’t go on there. It bumps into the one that’s ringed.'
const ASKED = 'That’s one put on for you. It’ll do nicely, but it won’t be a neat one.'
const TOUCHES = {
  nothing: 'It doesn’t touch anything there. The teeth have to meet.',
  idle: 'The teeth meet, but nothing turns that one yet.',
  joined: 'The teeth meet, so that one will go round.',
} as const
const ONE_MORE = 'One gear more, or one fewer, turns it round.'
const STUCK = 'It’s stuck! That one’s being pushed both ways. Take one off.'

function before({ board: { handle, thing } }: GearsState, knack: Knack): string {
  switch (knack) {
    case 'new': return 'Drag the gear that’s lit to the peg that’s lit. That’s just this once, to show you.'
    case 'learning': return `Drag gears to the pegs, and join ${handle} up to ${thing}. Its sign shows which way it should turn.`
    case 'hint': return `You’ve a feel for this now. The pegs that are lit get ${handle} to ${thing}.`
    case 'usual': return `You know how this goes. Or the pegs that are lit get ${handle} to ${thing}.`
  }
}

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

const all = ({ board: { handle, thing } }: GearsState) => `That’s ${handle} joined up to ${thing}. Turn it and see.`

function turned({ board, turned: turning }: GearsState): string {
  const { handle, thing } = board
  if (!turning)
    return ''
  if (turning.stuck)
    return STUCK
  switch (turning.goes) {
    case 'right': return `Round they go. ${capital(thing)} goes the right way.`
    case 'backwards': return `${capital(thing)} goes round backwards. ${ONE_MORE}`
    case 'still': return `${capital(handle)} goes round, and ${thing} doesn’t. Nothing reaches it.`
  }
}

function put(state: GearsState, gear: Cog): string {
  const { board, on } = state
  const joined = joinedUp(board, on)
  if (joined.has(board.must))
    return all(state)
  return joined.has(on.find(other => isAt(other, gear)) ?? gear)
    ? TOUCHES.joined
    : [board.turns, ...on, board.must].some(other => mesh(gear, other)) ? TOUCHES.idle : TOUCHES.nothing
}

/** `asked` is what it says for one put on for you, when that is no worse. */
export function sayingFor(state: GearsState, knack: Knack, last: Did, asked = ASKED): string {
  switch (last.did) {
    case 'nothing':
    case 'put-back': return before(state, state.on.length > 0 && knack === 'new' ? 'learning' : knack)
    case 'pick-up': return PICKED_UP
    case 'press-a-bare-peg': return BARE_PEG
    case 'too-close': return TOO_CLOSE
    case 'ask': return joinedUp(state.board, state.on).has(state.board.must) ? all(state) : asked
    case 'put': return put(state, last.gear)
    case 'turn': return turned(state)
  }
}

/** The longest thing it can say about this one, for the room that is kept. */
export function longestFor(state: GearsState): string {
  const { board } = state
  const ends = (['right', 'backwards', 'still'] as const).map(goes => turned({ ...state, turned: { going: [], stuck: null, goes } }))
  return [PICKED_UP, BARE_PEG, TOO_CLOSE, ASKED, STUCK, ...Object.values(TOUCHES), all(state), ...ends, ...(['new', 'learning', 'hint', 'usual'] as const).map(knack => before({ ...state, board }, knack))]
    .reduce((longest, words) => words.length > longest.length ? words : longest)
}

/** More of it, for anybody who cannot see where things are. */
export function placesFor(state: GearsState, last: Did): string {
  switch (last.did) {
    case 'put': return `${pegAloud(state, last.gear)} ${touchingAloud(state, last.gear)}`
    case 'ask': return state.on.map(gear => pegAloud(state, gear)).join(' ')
    case 'too-close': return tooCloseAloud(last.other)
    case 'turn': return state.turned ? turningAloud(state.board, state.turned).join(' ') : ''
    default: return ''
  }
}

export const boardWords = (state: GearsState): string => boardAloud(state).join(' ')
