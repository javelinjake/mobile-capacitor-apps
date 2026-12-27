import type { Rng } from '@ld/utils/random/rng'
import type { Save } from '../../rules/types'
import type { AnyClockId } from './index'
import { bigDayDice } from '../../rules/big-day'
import rules from './clocks.json'

/**
 * What it takes to put each of them on an hour. Every clock is a few buttons and nothing else, with no clock running while you
 * think, and a wrong one only ever gets you something to laugh at and another go. None of them works like any of the others.
 */
export interface Toy {
  id: AnyClockId
  /** What you can see has changed: how far round a hand is, which of four are on, how many waves have been. Each clock has its own. */
  parts: readonly number[]
  /** What is not the same every year: which button comes first, which clock wakes which, what is carved on the sundial. */
  luck: readonly number[]
  /** What there is to do to it now. */
  moves: readonly string[]
  /** How many times Dev’s have been touched, so that somebody who is stuck gets a word from him. */
  goes?: number
  /** Which of its own lines is being said. */
  says: string
  /** It is on, and there is nothing more to do to it. */
  isOn: boolean
}

type Changes = Partial<Pick<Toy, 'parts' | 'moves' | 'says' | 'isOn' | 'goes'>>

interface Rules {
  start: (dice: Rng) => Pick<Toy, 'parts' | 'luck' | 'moves'>
  press: (toy: Toy, move: string) => Changes
  /** What somebody would press who had read what it says. */
  think: (toy: Toy) => string
}

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index)
const done: Changes = { isOn: true, moves: [], says: 'on' }

/** The cooker’s three buttons, by the pictures on them. Nobody has ever known what any of them does. */
export const COOKER_BUTTONS = ['bell', 'pan', 'flake'] as const

/** In the order that is on Bex’s note, and then a thump. Get one wrong and it is defrosting, and it is back to the top. */
const kitchen: Rules = {
  start: dice => ({ parts: [0], luck: dice.shuffle(upTo(COOKER_BUTTONS.length)), moves: COOKER_BUTTONS }),
  press: ({ parts: [pressed = 0], luck }, move) => {
    if (move === 'thump')
      return done
    if (COOKER_BUTTONS[luck[pressed]!] !== move)
      return { parts: [0], says: 'wrong' }
    const isAll = pressed + 1 === luck.length
    return { parts: [pressed + 1], says: isAll ? 'all' : 'right', ...isAll && { moves: ['thump'] } }
  },
  think: ({ parts: [pressed = 0], luck }) => COOKER_BUTTONS[luck[pressed]!] ?? 'thump',
}

const { minutesATurn, fast } = rules.postOffice
/** Turns of the hand that make an hour, and so leave it as wrong as Pat likes it. */
export const TURNS_IN_AN_HOUR = 60 / minutesATurn
/** And the turns that make it right, which will not do at all. */
const TURNS_TO_RIGHT = TURNS_IN_AN_HOUR - fast / minutesATurn

/** What the post office clock says once it has been turned this far, when it is really `minute`. */
export const postOfficeSays = (minute: number, turns: number): number => minute - 60 + fast + turns * minutesATurn

const postOffice: Rules = {
  start: () => ({ parts: [0], luck: [], moves: ['back', 'on', 'stop'] }),
  press: ({ parts: [turns = 0] }, move) => {
    if (move !== 'stop')
      return { parts: [Math.max(0, Math.min(TURNS_IN_AN_HOUR * 2, turns + (move === 'on' ? 1 : -1)))], says: 'turning' }
    if (turns === TURNS_IN_AN_HOUR)
      return done
    return { says: turns === TURNS_TO_RIGHT ? 'right' : turns < TURNS_IN_AN_HOUR ? 'short' : 'long' }
  },
  think: ({ parts: [turns = 0] }) => turns === TURNS_IN_AN_HOUR ? 'stop' : turns < TURNS_IN_AN_HOUR ? 'on' : 'back',
}

/** How many times the cuckoo says it by herself, which is one short of what it is now. */
export const cuckoosAt = (minute: number): number => (Math.floor(minute / 60) + 10) % 12 + 1

/** She does what she knows, and stops. Somebody has to say the last one. */
const cafe: Rules = {
  start: () => ({ parts: [0], luck: [], moves: ['listen'] }),
  press: (_, move) => move === 'listen' ? { parts: [1], moves: ['wait', 'cuckoo'], says: 'stops' } : move === 'cuckoo' ? done : { says: 'waits' },
  think: ({ parts: [isOut] }) => isOut ? 'cuckoo' : 'listen',
}

export const alarmClock = (index: number) => `clock-${index}`
/** The one facing the wall, the third of them. It is always the last to be woken, and it wakes nobody. */
export const AT_THE_WALL = rules.atTheWall

/** Each of the four sets one other off as well, all but the one at the wall. `luck` is the order they wake each other in. */
const flats: Rules = {
  start: dice => ({ parts: upTo(rules.alarmClocks).map(() => 0), luck: [...dice.shuffle(upTo(rules.alarmClocks).filter(index => index !== AT_THE_WALL)), AT_THE_WALL], moves: upTo(rules.alarmClocks).map(alarmClock) }),
  press: ({ parts, luck, moves, goes = 0 }, move) => {
    const pressed = moves.indexOf(move)
    const woken = luck[luck.indexOf(pressed) + 1]
    const after = parts.map((isOn, index) => index === pressed || index === woken ? 1 - isOn : isOn)
    if (after.every(isOn => isOn === 1))
      return { ...done, parts: after }
    // Nobody is left going round and round. After this many he says which one is next, and he goes on saying it.
    if (goes + 1 >= rules.muttersAfter)
      return { parts: after, goes: goes + 1, says: 'mutters' }
    const [ours, other] = [after[pressed] === 1, woken !== undefined && after[woken] === 1]
    const says = woken === undefined ? ours ? 'alone' : 'alone-back' : ours ? other ? 'both' : 'woke' : other ? 'huff' : 'neither'
    return { parts: after, goes: goes + 1, says }
  },
  // Along the line of who wakes whom, putting right whichever comes first, so that each only has the ones after it to answer for.
  think: ({ parts, luck }) => {
    const wanted: number[] = []
    let woken = 0
    for (const index of luck) {
      const isPressed = (parts[index]! + woken) % 2 === 0
      if (isPressed)
        wanted.push(index)
      woken = isPressed ? 1 : 0
    }
    return alarmClock(wanted[0]!)
  },
}

/** What might be carved round the sundial, and so what will win it round. */
export const OPINIONS = ['sun', 'first', 'asked', 'sunny'] as const

/** It does not hold with it. There is one thing to say to it that answers what is carved on it, and two more that do not. */
const allotments: Rules = {
  start: (dice) => {
    const [carved, ...others] = dice.shuffle(upTo(OPINIONS.length))
    return { parts: [0], luck: [carved!], moves: dice.shuffle([carved!, ...others.slice(0, rules.replies - 1)]).map(index => OPINIONS[index]!) }
  },
  press: ({ parts: [goes = 0], luck: [carved], moves }, move) =>
    move === OPINIONS[carved!] ? { ...done, parts: [goes] } : { parts: [goes + 1], moves: moves.filter(other => other !== move), says: `not-${move}` },
  think: ({ luck: [carved] }) => OPINIONS[carved!]!,
}

/** The four flaps on the bench. */
export const FLAPS = ['now', 'was', 'soon', 'tea'] as const

const station: Rules = {
  start: dice => ({ parts: [0], luck: [], moves: dice.shuffle(FLAPS) }),
  press: ({ parts: [goes = 0], moves }, move) =>
    move === 'now' ? { ...done, parts: [goes] } : { parts: [goes + 1], moves: moves.filter(other => other !== move), says: `not-${move}` },
  think: () => 'now',
}

/** It is right already. It is the only one there is that you put on by leaving it alone. */
const works: Rules = {
  start: () => ({ parts: [0], luck: [], moves: ['on', 'leave'] }),
  press: ({ parts: [goes = 0] }, move) => move === 'leave' ? { ...done, parts: [goes] } : { parts: [goes + 1], says: 'early' },
  think: () => 'leave',
}

/** An hour further on, for a clock that runs backwards, is an hour back. */
const arcade: Rules = {
  start: () => ({ parts: [0], luck: [], moves: ['on', 'back'] }),
  press: ({ parts: [goes = 0] }, move) => move === 'back' ? { ...done, parts: [goes] } : { parts: [goes + 1], says: 'two-out' },
  think: () => 'back',
}

export const WAVES = rules.waves

/** Nobody can tell it. You wait for three waves, each of them bigger than somebody’s last word on the subject. */
const harbour: Rules = {
  start: dice => ({ parts: [0], luck: dice.shuffle(upTo(rules.waveSorts)).slice(0, WAVES), moves: ['wait'] }),
  press: ({ parts: [waves = 0], luck }, move) =>
    move === 'pin' ? done : { parts: [waves + 1], says: `wave-${luck[waves]}`, ...waves + 1 === WAVES && { moves: ['pin'] } },
  think: ({ moves: [only] }) => only!,
}

/** The last few of Cyril’s eighty-eight turns. */
const muchRattling: Rules = {
  start: () => ({ parts: [0], luck: [], moves: ['wind'] }),
  press: ({ parts: [turns = 0] }) => turns + 1 === rules.winds ? { ...done, parts: [turns + 1] } : { parts: [turns + 1], says: `wind-${turns + 1}` },
  think: () => 'wind',
}

const RULES: Record<AnyClockId, Rules> = { kitchen, 'post-office': postOffice, cafe, flats, allotments, station, works, arcade, harbour, 'much-rattling': muchRattling }

/** One of them, as you come up to it. Different every year, in the ways that it can be. */
export function startToy(save: Pick<Save, 'seed' | 'day'>, id: AnyClockId): Toy {
  return { id, ...RULES[id].start(bigDayDice(save, 'clocks-forward', id)), says: 'looks', isOn: false }
}

/** You have done something to it. The same toy back when that is not something you can do. */
export function pressed(toy: Toy, move: string): Toy {
  return toy.moves.includes(move) ? { ...toy, ...RULES[toy.id].press(toy, move) } : toy
}

/** What to do next, for somebody who has read what it says. Null once it is on. */
export const nextMove = (toy: Toy): string | null => toy.isOn ? null : RULES[toy.id].think(toy)
