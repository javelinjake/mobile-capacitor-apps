import type { Bits } from './things'
import { alarmClock, deskLamp, readingLight } from './bedside'
import { breadBin, toaster, whisk } from './kitchen'
import { beeRadio, cassettePlayer, jokeBox } from './playing'
import { bathToy, mouse, train } from './toys'

/** What each of the twelve is drawn from, by its id in `core/src/games/things`. */
export const BITS: Record<string, Bits> = {
  'toaster': toaster,
  'desk-lamp': deskLamp,
  'cassette-player': cassettePlayer,
  'wind-up-mouse': mouse,
  'alarm-clock': alarmClock,
  'electric-whisk': whisk,
  'toy-train': train,
  'bread-bin': breadBin,
  'bath-toy': bathToy,
  'reading-light': readingLight,
  'joke-box': jokeBox,
  'bee-radio': beeRadio,
}

export type { Bits } from './things'
