import type { InstrumentId } from './instruments'
import type { Bar, Tune } from './notes'
import type { Band } from './play-note'
import { INSTRUMENTS } from './instruments'
import { barsOf, toHertz } from './notes'

/** How long one tune takes to give way to the next, in seconds. */
export const FADE = 1
/** Room to put the first notes in before their time comes. */
const LEAD = 0.08

export interface Start {
  /** The bar to start from. */
  from?: number
  isLooping?: boolean
  /** Seconds to wait first. */
  after?: number
  /** Piano keys that make no sound. */
  missing?: readonly number[]
  /** It reached its end. Never called for one that loops or is stopped. */
  onEnd?: () => void
}

interface Playing {
  bars: Bar[]
  volume: GainNode
  /** The bar to put in next, and when it starts. */
  next: number
  at: number
  options: Start
  /** Notes put in and not finished. */
  notes: Set<OscillatorNode>
  timer?: ReturnType<typeof setTimeout>
}

/**
 * Plays one tune at a time. Each bar is put in when the one before it starts, so a phone that stops to think for a moment
 * does not drop a note, and there is never more than two bars of anything waiting.
 */
export function createTunePlayer(context: BaseAudioContext, band: Band, out: AudioNode) {
  let playing: Playing | null = null
  let isHeld = false

  /** Puts in the next bar if it is due, then waits for the one after. */
  function turn(now: Playing) {
    clearTimeout(now.timer)
    if (isHeld || playing !== now)
      return
    const isOver = now.next >= now.bars.length
    if (dueAt(now) <= context.currentTime) {
      if (isOver)
        return finish(now)
      putIn(now)
    }
    now.timer = setTimeout(turn, Math.max(60, (dueAt(now) - context.currentTime) * 1000), now)
  }

  /** The next bar goes in as the one before it starts. With none left, it is the end that is waited for. */
  function dueAt({ bars, next, at }: Playing): number {
    return next >= bars.length ? at : at - bars[(next + bars.length - 1) % bars.length]!.seconds
  }

  function finish(now: Playing) {
    playing = null
    drop(now, 0)
    now.options.onEnd?.()
  }

  function putIn(now: Playing) {
    // The phone was busy, or asleep, for longer than a bar: carry on from here instead of hurrying to catch up.
    now.at = Math.max(now.at, context.currentTime + LEAD)
    const bar = now.bars[now.next]!
    for (const note of bar.notes) {
      if (now.options.missing?.includes(note.key))
        continue
      const source = band.play(now.volume, withSwell(note.instrument, note.swells), { hertz: toHertz(note.key), at: now.at + note.at, seconds: note.seconds, gain: note.gain })
      now.notes.add(source)
      source.addEventListener('ended', () => now.notes.delete(source))
    }
    now.at += bar.seconds
    now.next = now.options.isLooping ? (now.next + 1) % now.bars.length : now.next + 1
  }

  function drop(old: Playing, seconds: number) {
    clearTimeout(old.timer)
    const { gain } = old.volume
    const now = context.currentTime
    const level = gain.value
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(level, now)
    gain.linearRampToValueAtTime(0, now + seconds)
    for (const note of old.notes)
      note.stop(now + seconds)
    setTimeout(() => old.volume.disconnect(), (seconds + 1) * 1000)
  }

  /** Fades out what is playing. Says which bar it had got to, so it can be picked up again there. */
  function stop(seconds = FADE): number {
    const old = playing
    playing = null
    if (!old)
      return 0
    drop(old, seconds)
    return Math.max(0, old.next - 1)
  }

  return {
    play(tune: Tune, options: Start = {}) {
      stop()
      const volume = context.createGain()
      const now = context.currentTime
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime(1, now + (options.isLooping ? FADE : LEAD))
      volume.connect(out)
      playing = { bars: barsOf(tune), volume, next: options.from ?? 0, at: now + LEAD + (options.after ?? 0), options, notes: new Set() }
      putIn(playing)
      turn(playing)
    },
    stop,
    /** The audio clock has stopped, or started again. */
    hold(value: boolean) {
      isHeld = value
      if (playing)
        turn(playing)
    },
  }
}

export type TunePlayer = ReturnType<typeof createTunePlayer>

const swelling = new Map<string, typeof INSTRUMENTS[InstrumentId]>()

/** The same instrument, coming in slowly. One copy for each speed, so its wave is made once. */
export function withSwell(id: InstrumentId, swells?: number) {
  if (swells === undefined)
    return INSTRUMENTS[id]
  const name = `${id} ${swells}`
  const found = swelling.get(name) ?? { ...INSTRUMENTS[id], rises: swells, stops: swells * 0.4 }
  swelling.set(name, found)
  return found
}
