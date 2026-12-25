import type { Room, Save, Tile } from '@ld/little-fixing-core'
import type { Shown } from './shown'
import type { sound } from '@/lib/sound'
import { monthOf, ownPrinters, rooms, underfoot, weatherOn } from '@ld/little-fixing-core'
import { isYoursDone } from './noticing'

/** What of the sound the village needs, so a test can stand in for it. */
export type Speakers = Pick<typeof sound, 'setPlace' | 'setHum' | 'play' | 'speak' | 'playEnding'>

/** A printer can be heard from this many tiles away. */
const HUM_REACH = 7
/** The last village minutes of a print, when the hum climbs a note. */
const NEARLY_DONE = 10

/** How near a running printer is, and whether it is nearly done. The nearest one is the one you hear. */
export function humAt(room: Room, save: Save, you: Tile): { level: number, isNearlyDone: boolean } {
  const own = ownPrinters(save)
  const running = room.things.flatMap(({ at, use }) => {
    const job = use.kind === 'printer'
      ? own[use.slot]?.job
      : use.kind === 'bench' ? save.printers.find(({ job: on }) => on?.bench === use.bench)?.job : null
    return job ? [{ left: job.left, far: Math.min(...at.map(({ x, y }) => Math.hypot(x - you.x, y - you.y))) }] : []
  })
  const [nearest] = running.sort((a, b) => a.far - b.far)
  return nearest
    ? { level: Math.max(0, 1 - nearest.far / HUM_REACH), isNearlyDone: nearest.left <= NEARLY_DONE }
    : { level: 0, isNearlyDone: false }
}

/** Listens to a game, and plays what happens in it. It changes nothing. */
export function hear({ getShown, subscribe }: { getShown: () => Shown, subscribe: (listener: () => void) => () => void }, speakers: Speakers): () => void {
  let before = getShown()

  const arrive = ({ room, save }: Shown) => speakers.setPlace(room, rooms[room].area, { month: monthOf(save.day), weather: weatherOn(save) })
  function hum({ room, at, save }: Shown) {
    const { level, isNearlyDone } = humAt(rooms[room], save, at)
    speakers.setHum(level, isNearlyDone)
  }

  function change(now: Shown) {
    const { save, room, at, line, page } = now
    // You wake up in the room you went to sleep in, under another sky.
    if (room === before.room && save.day !== before.save.day)
      arrive(now)
    if (room !== before.room) {
      arrive(now)
      // Along the lane from one place to the next there is no door.
      if (room === 'tram' || before.room === 'tram')
        speakers.play('tram-bell')
      else if (!rooms[room].outside || !rooms[before.room].outside)
        speakers.play('door')
    }
    else if (at !== before.at) {
      speakers.play(`step-${underfoot(rooms[room], at)}`)
    }
    if (room !== before.room || at !== before.at || save.printers !== before.save.printers)
      hum(now)
    if (line && line !== before.line && line.who)
      speakers.speak(line.who, line.words)
    if (save !== before.save && isYoursDone(before.save, save))
      speakers.play('beep')
    if (save.cash > before.save.cash)
      speakers.play('coin')
    if (page && page !== before.page)
      turnTo(page)
  }

  /** The broken organ wheezes when you lean in to measure it. */
  function turnTo(page: NonNullable<Shown['page']>) {
    if (page.kind === 'ending')
      speakers.playEnding()
    else if (page.kind === 'measure' && page.part === 'fair-organ-keys')
      speakers.play('organ-broken')
    else if (page.kind === 'pegboard')
      speakers.play('drawer')
    else if (page.kind === 'notebook')
      speakers.play('page')
  }

  arrive(before)
  hum(before)
  return subscribe(() => {
    const now = getShown()
    change(now)
    before = now
  })
}
