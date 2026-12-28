import type { Room, Save, Showing, Tile } from '@ld/little-fixing-core'
import type { Shown } from './shown'
import type { sound, SoundName } from '@/lib/sound'
import { broughtBy, find, isBandPlaying, isNeatJob, lookOf, monthOf, onTheStep, printerAt, rooms, underfoot, village, weatherOn, whatShows } from '@ld/little-fixing-core'
import { chapterNoises } from './chapter-noises'
import { houseNoises } from './house-noises'
import { isYoursDone, pickedUp, tookOffTheSand } from './noticing'
import { villageNoises } from './villages'

/** What of the sound the village needs, so a test can stand in for it. */
export type Speakers = Pick<typeof sound, 'setPlace' | 'setHum' | 'play' | 'speak' | 'playEnding'>

/** A printer can be heard from this many tiles away. */
const HUM_REACH = 7
/** The last village minutes of a print, when the hum climbs a note. */
const NEARLY_DONE = 10

/** How near a running printer is, and whether it is nearly done. The nearest one is the one you hear. */
export function humAt(room: Room, save: Save, you: Tile): { level: number, isNearlyDone: boolean } {
  const running = room.things.flatMap(({ at, use }) => {
    const job = use.kind === 'printer'
      ? printerAt(save, use.slot)?.job
      : use.kind === 'bench' ? save.printers.find(({ job: on }) => on?.bench === use.bench)?.job : null
    return job ? [{ left: job.left, far: Math.min(...at.map(({ x, y }) => Math.hypot(x - you.x, y - you.y))) }] : []
  })
  const [nearest] = running.sort((a, b) => a.far - b.far)
  return nearest
    ? { level: Math.max(0, 1 - nearest.far / HUM_REACH), isNearlyDone: nearest.left <= NEARLY_DONE }
    : { level: 0, isNearlyDone: false }
}

/** What each thing that can be wrong with a mended part sounds like. */
const SHOWS: Record<Showing, SoundName> = { 'droops': 'droop', 'too-tight': 'squeak', 'too-loose': 'rattle', 'snapped': 'twang', 'sticks-out': 'catch', 'backwards': 'wrong-way' }

/** What is wrong with the thing these words are about, which are said as it goes in and whenever you look at it. */
function wrongWith(save: Save, words: string): Showing | null {
  const part = Object.keys(save.fitted).find(id => lookOf(village, save, id) === words)
  return part ? whatShows(village, save, part) : null
}

/**
 * A job that has just gone in and could not have come out better. The quick ones have nothing in them to be neat at, and a
 * second one that squeaks is nothing to ring a bell for, whatever its hook is made of.
 */
function isJustNeat(before: Save, after: Save): boolean {
  return Object.keys(after.fitted).some((id) => {
    const { skills = [], eachPiece = [] } = find(village, id)
    return after.fitted[id] !== before.fitted[id] && skills.length + eachPiece.length > 0 && isNeatJob(village, after, id) && !whatShows(village, after, id)
  })
}

/** What is on the step that came in it. Fitz walks round with his, the night boats have no engine you would hear up here, and a basket on a cable has a bell of its own. */
const fromTheVan = (save: Save) => onTheStep(save).filter(parcel => parcel.minute === undefined && !broughtBy(save, parcel)).length

/** Listens to a game, and plays what happens in it. It changes nothing. When things should be calm, no print is made over again. */
export function hear({ getShown, subscribe }: { getShown: () => Shown, subscribe: (listener: () => void) => () => void }, speakers: Speakers, isCalm: () => boolean = () => false): () => void {
  let before = getShown()

  const arrive = ({ room, save }: Shown) => speakers.setPlace(room, rooms[room].area, { month: monthOf(save.day), weather: weatherOn(save) }, room === 'pier' && isBandPlaying(save))
  function hum({ room, at, save }: Shown) {
    const { level, isNearlyDone } = humAt(rooms[room], save, at)
    speakers.setHum(level, isNearlyDone)
  }

  function change(now: Shown) {
    const { save, room, at, line, page } = now
    // You wake up in the room you went to sleep in, under another sky. And bands keep their own hours.
    if (room === before.room && (save.day !== before.save.day || (room === 'pier' && isBandPlaying(save) !== isBandPlaying(before.save))))
      arrive(now)
    if (room !== before.room) {
      arrive(now)
      // Along the lane from one place to the next there is no door.
      if (room === 'tram' || before.room === 'tram')
        speakers.play('tram-bell')
      else if (room === 'railcar' || before.room === 'railcar')
        speakers.play('horn')
      else if (!rooms[room].outside || !rooms[before.room].outside)
        speakers.play('door')
    }
    else if (at !== before.at) {
      speakers.play(`step-${underfoot(rooms[room], at)}`)
    }
    if (room !== before.room || at !== before.at || save.printers !== before.save.printers)
      hum(now)
    if (line && line !== before.line) {
      if (line.who)
        speakers.speak(line.who, line.words)
      const wrong = line.who ? null : wrongWith(save, line.words)
      if (wrong)
        speakers.play(SHOWS[wrong])
    }
    if (save.fitted !== before.save.fitted && isJustNeat(before.save, save))
      speakers.play('brass')
    if (save !== before.save && !isCalm() && pickedUp(before.save, save))
      speakers.play('whole-print')
    const found = tookOffTheSand(before.save, save)
    if (found)
      speakers.play(found === 'find' ? 'find' : 'pick-up')
    if (save !== before.save && isYoursDone(before.save, save))
      speakers.play('beep')
    if (save.cash > before.save.cash)
      speakers.play('coin')
    if (save !== before.save && fromTheVan(save) > fromTheVan(before.save))
      speakers.play('van')
    if (page && page !== before.page)
      turnTo(page)
    for (const noise of [...villageNoises(before, now), ...houseNoises(before, now), ...chapterNoises(before, now)])
      speakers.play(noise)
  }

  /** The broken organ wheezes when you lean in to measure it. */
  function turnTo(page: NonNullable<Shown['page']>) {
    // Pat has just said it, and Mags cannot keep it in any longer.
    if (page.kind === 'book' && before.line)
      speakers.play('cheer')
    else if (page.kind === 'ending')
      speakers.playEnding()
    else if (page.kind === 'measure' && page.part === 'fair-organ-keys')
      speakers.play('organ-broken')
    else if (page.kind === 'pegboard')
      speakers.play('drawer')
    else if (page.kind === 'notebook' || page.kind === 'ordering' || page.kind === 'set' || page.kind === 'letters' || page.kind === 'plans' || page.kind === 'story' || page.kind === 'book')
      speakers.play('page')
    else if (page.kind === 'parcel')
      speakers.play('parcel')
  }

  arrive(before)
  hum(before)
  return subscribe(() => {
    const now = getShown()
    change(now)
    before = now
  })
}
