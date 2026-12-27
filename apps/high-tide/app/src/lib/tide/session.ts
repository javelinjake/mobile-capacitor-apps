import type { Beach, Ending, Scoop, Tide, WaveNote } from '@ld/high-tide-core'
import { createFixedStep } from '@ld/game'
import { movesSand, percentLeft, scoopsFor, startTide, WatchedTide, WAVES } from '@ld/high-tide-core'

/** `digging` until the button is pressed, however long that takes. */
export type Phase = 'digging' | 'tide' | 'won' | 'lost'

/** What the words on the screen need. The picture is drawn from `getTide`, which changes far more often. */
export interface PlayView {
  phase: Phase
  scoops: readonly Scoop[]
  wave: number
  percent: number
  /** Tides that had been and gone when this go started. Each go has a castle of its own, picked by this. */
  goes: number
  ending?: Ending
  /** The last wave to have finished, for a screen reader. */
  note?: WaveNote
}

export type Moment = 'hit' | 'slump' | 'over'
export type Dug = 'dug' | 'none-left' | 'does-nothing'

const STEP_MS = 1000 / 60
/** However long the screen was away, no more than this many steps are played for one frame. */
const MOST_STEPS_A_FRAME = 5
/** With less movement, each wave is one picture, taken when it has come as far up the beach as it is going to. */
const PICTURE_AT = Math.round(WAVES.push * 1.5)
/** Steps from a wave starting to the most of it reaching the sand. */
const HITS_AT = WAVES.push / 2

export interface PlaySession {
  getView: () => PlayView
  getTide: () => Tide
  subscribe: (listener: () => void) => () => void
  /** Told about each wave hitting the beach, each wall going, and the end. */
  onMoment: (listener: (moment: Moment) => void) => () => void
  dig: (scoop: Scoop) => Dug
  undo: () => void
  /** Clean sand, whatever was dug and whatever the sea has done. */
  clear: () => void
  letIn: () => void
  /**
   * Real time has gone by. Plays as many sixtieths of a second as fit in it, so a better screen does not get a better
   * tide. Faster tides play two steps for each one, and never a longer step.
   */
  pass: (milliseconds: number, isFaster?: boolean) => void
  /** Straight to the next picture worth seeing: the top of the next wave, or the end. */
  passToNextPicture: () => void
  /** Back to the sand as it was dug, before the sea got to it. */
  goBack: () => void
}

/** One beach being dug and flooded, as many times as it takes. It knows nothing about screens or saves. */
export function createPlaySession(beach: Beach, digging: readonly Scoop[], goes = 0): PlaySession {
  const listeners = new Set<() => void>()
  const momentListeners = new Set<(moment: Moment) => void>()
  const steps = createFixedStep(STEP_MS, MOST_STEPS_A_FRAME)
  let watched: WatchedTide | undefined
  let tide = startTide(beach, digging)
  /** Counts down to the wave hitting. */
  let untilHit = 0
  let view: PlayView = { phase: 'digging', scoops: digging, wave: 0, percent: 100, goes }

  function show(change: Partial<PlayView>) {
    view = { ...view, ...change }
    listeners.forEach(listener => listener())
  }
  const tell = (moment: Moment) => momentListeners.forEach(listener => listener(moment))

  function dugOver(scoops: readonly Scoop[]) {
    const isNewGo = view.ending !== undefined
    watched = undefined
    tide = startTide(beach, scoops)
    show({ phase: 'digging', scoops, wave: 0, percent: 100, goes: view.goes + (isNewGo ? 1 : 0), ending: undefined, note: undefined })
  }

  function step() {
    if (!watched || watched.tide.isOver)
      return
    const { slumps } = watched
    watched.step()
    if (watched.slumps > slumps)
      tell('slump')
    if (watched.tide.wave > view.wave)
      untilHit = HITS_AT
    else if (untilHit > 0 && --untilHit === 0)
      tell('hit')
    const percent = percentLeft(watched.tide.left)
    const note = watched.notes.at(-1)
    if (watched.tide.isOver) {
      show({ phase: watched.tide.left > 0 ? 'won' : 'lost', wave: watched.tide.wave, percent, note, ending: watched.ending })
      tell('over')
    }
    else if (watched.tide.wave !== view.wave || percent !== view.percent || note !== view.note) {
      show({ wave: watched.tide.wave, percent, note })
    }
  }

  return {
    getView: () => view,
    getTide: () => tide,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    onMoment(listener) {
      momentListeners.add(listener)
      return () => {
        momentListeners.delete(listener)
      }
    },
    dig(scoop) {
      if (view.phase !== 'digging' || view.scoops.length >= scoopsFor(beach))
        return 'none-left'
      if (!movesSand(beach, view.scoops, scoop))
        return 'does-nothing'
      dugOver([...view.scoops, scoop])
      return 'dug'
    },
    undo() {
      if (view.phase === 'digging' && view.scoops.length > 0)
        dugOver(view.scoops.slice(0, -1))
    },
    clear: () => dugOver([]),
    letIn() {
      if (view.phase !== 'digging')
        return
      watched = new WatchedTide(beach, view.scoops)
      tide = watched.tide
      untilHit = 0
      steps.reset()
      show({ phase: 'tide' })
    },
    pass(milliseconds, isFaster = false) {
      if (view.phase !== 'tide')
        return
      steps.advance(milliseconds, () => {
        step()
        if (isFaster)
          step()
      })
    },
    passToNextPicture() {
      const wanted = view.wave + 1
      let since = 0
      while (view.phase === 'tide' && since < PICTURE_AT) {
        step()
        if (view.wave >= wanted)
          since++
      }
    },
    goBack: () => dugOver(view.scoops),
  }
}
