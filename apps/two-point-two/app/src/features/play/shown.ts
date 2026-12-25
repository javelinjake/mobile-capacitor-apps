import type { Job, Look, Stop } from '@ld/two-point-two-core'
import { isAway } from '@ld/two-point-two-core'

export interface PadShown { isHeld: boolean, word: string }

/** Everything on the play screen that is words or changes in steps. What moves is drawn separately, every frame. */
export interface Shown {
  job: Job | 'away'
  prompt: string
  jack: PadShown
  gun: PadShown
}

/** This much of the way there, the gun says it is nearly done. */
const NEARLY = 0.6
/** How long a swipe at a done-up wheel goes on being answered. */
const REFUSED_FOR = 700

/** The old tyre cannot come off round the gun. Once it has, the gun can wait there for the next nut. */
const isGunInTheWay = ({ job, gunSince, oldOffSince }: Stop) => job === 'swap' && gunSince !== null && oldOffSince === null

/** What to do next, or what just went wrong. */
function promptFor({ stop, isPenalty, nut }: Look, at: number): string {
  const { job, jackSince, gunSince, refusedAt, swipes } = stop
  if (stop.lost)
    return 'That’s your wheel.'
  if (isAway(stop))
    return 'Go, go, go.'
  if (at < 0)
    return jackSince === null && gunSince === null ? 'Box, box' : 'Not yet'
  if (isPenalty)
    return 'Too soon. Half a second.'
  if (job === 'jackDown')
    return gunSince !== null && jackSince === null ? 'Let go of the gun.' : 'Green! Drop the jack.'
  if (jackSince === null)
    return 'Hold the jack'
  if (job === 'jackUp')
    return 'Up it goes'
  if (job === 'swap')
    return isGunInTheWay(stop) ? 'Loose. Let go of the gun.' : swipes.length === 0 ? 'Old tyre off' : swipes.length === 1 ? 'New tyre on' : 'Gun on. Wait for green.'
  if (job === 'nutOff')
    return refusedAt !== null && at - refusedAt < REFUSED_FOR ? 'Nut first' : gunSince === null ? 'Gun on the nut' : 'Wait for the click.'
  return gunSince === null && nut.share > 0 ? 'Still pink. Hold it again.' : 'Gun on. Wait for green.'
}

function jackShown({ stop, height }: Look, at: number, ask: Asking): PadShown {
  const { job, jackSince } = stop
  if (jackSince === null)
    return { isHeld: false, word: at < 0 ? 'wait' : isAway(stop) || stop.lost || job === 'jackDown' ? 'down' : ask.hold }
  return { isHeld: true, word: job === 'jackDown' ? ask.letGo : height < 1 ? 'lifting' : 'holding' }
}

function gunShown({ stop, nut }: Look, at: number, ask: Asking): PadShown {
  const { job, gunSince } = stop
  const isNut = job === 'nutOff' || job === 'nutOn'
  if (gunSince === null)
    return { isHeld: false, word: isNut && at >= 0 && !stop.lost ? ask.hold : job === 'jackDown' || isAway(stop) ? 'done' : 'wait' }
  if (!isNut)
    return { isHeld: true, word: job === 'jackUp' || (job === 'swap' && !isGunInTheWay(stop)) ? 'ready' : ask.letGo }
  const [turning, nearly] = job === 'nutOff' ? ['loosening', 'almost loose'] : ['tightening', 'almost tight']
  return { isHeld: true, word: nut.share >= NEARLY ? nearly! : turning! }
}

interface Asking { hold: string, letGo: string }
const HOLDING: Asking = { hold: 'hold it', letGo: 'let go' }
const TAPPING: Asking = { hold: 'tap it', letGo: 'tap it off' }

export function shownFor(seen: Look, at: number, isTapping: boolean): Shown {
  const ask = isTapping ? TAPPING : HOLDING
  return { job: seen.stop.job, prompt: promptFor(seen, at), jack: jackShown(seen, at, ask), gun: gunShown(seen, at, ask) }
}

const isSamePad = (one: PadShown, two: PadShown) => one.isHeld === two.isHeld && one.word === two.word
export const isSameShown = (one: Shown, two: Shown) => one.job === two.job && one.prompt === two.prompt && isSamePad(one.jack, two.jack) && isSamePad(one.gun, two.gun)
