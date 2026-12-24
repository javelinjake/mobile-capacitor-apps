import type { Person, Wedding } from '@ld/not-next-to-keith-core'
import type { TableState } from './table-state'
import {
  clueStates,
  coupleNames,
  describeMove,
  finishWedding,
  isFull,
  isSolved,
  keepTable,
  pickUpWhereLeft,
  showHint,
  togglePencil,
  unhappyPeople,
  whoIsIn,
} from '@ld/not-next-to-keith-core'
import { useEffect, useRef, useState } from 'react'
import { today } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { game, useSettings } from '@/lib/save/game'
import { setReminders } from '@/lib/services/reminder'
import { telemetry } from '@/lib/services/telemetry'
import { playSound } from '@/lib/sounds/sounds'
import { dropBack, dropInto, sitDownToPlay, takeBack, tapChair, tapGuest } from './table-state'
import { useTimeAtTable } from './use-time-at-table'

/** How long everybody looks at Keith before the page turns. */
const LOOK_AT_KEITH_MS = 1300

function howManyUnhappy(wedding: Wedding, state: TableState): number {
  return unhappyPeople(wedding, state.playing.seating).length
}

/**
 * One wedding being played: the state, everything the player can do to it, and what follows from that (saving, sounds,
 * a buzz, words for a screen reader, and finishing). The rules themselves are all in core.
 */
export function useTable(wedding: Wedding, onSolved: () => void) {
  const settings = useSettings()
  const [isFirstTime] = useState(() => game.getView().save.tables[wedding.id] === undefined)
  const [state, setState] = useState(() => sitDownToPlay(pickUpWhereLeft(game.getView().save, wedding)))
  const [announcement, setAnnouncement] = useState('')
  const [isFinished, setFinished] = useState(false)
  const finishing = useRef<ReturnType<typeof setTimeout> | null>(null)
  const secondsNow = useTimeAtTable(state.playing.seconds)

  const showsClashes = settings.showClashes || state.checked

  useEffect(() => () => {
    if (finishing.current)
      clearTimeout(finishing.current)
  }, [])

  // Put away exactly as it is after every move, and when leaving, so a closed app loses nothing.
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
    if (!isFinished)
      game.change(save => keepTable(save, wedding.id, { ...state.playing, seconds: secondsNow() }))
  }, [state, isFinished, wedding, secondsNow])

  useEffect(() => {
    if (isFirstTime)
      telemetry.track('wedding_started', { id: wedding.id, seats: wedding.seats })
    return () => {
      if (finishing.current)
        return
      const { playing } = latest.current
      game.change(save => keepTable(save, wedding.id, { ...playing, seconds: secondsNow() }))
      const cluesMet = clueStates(wedding, playing.seating).filter(clue => clue === 'yes').length
      telemetry.track('wedding_left', { id: wedding.id, cluesMet })
    }
  }, [wedding, isFirstTime, secondsNow])

  function finish(done: TableState) {
    const playing = { ...done.playing, seconds: secondsNow() }
    setFinished(true)
    game.change(save => finishWedding(save, wedding, playing, today()))
    telemetry.track('wedding_solved', {
      id: wedding.id,
      seconds: Math.round(playing.seconds),
      hints: playing.hintsShown.length,
      keithMoves: playing.keithMoves,
    })
    void setReminders()
    haptics.buzz('success')
    playSound('glass')
    setAnnouncement(`${coupleNames(wedding.couple)}’s table is done. Nobody’s crying.`)
    finishing.current = setTimeout(onSolved, LOOK_AT_KEITH_MS)
  }

  /** Takes on a new state after a move, with whatever noise it makes. */
  function settle(next: TableState) {
    if (isFinished)
      return
    setState(next)
    if (next.playing.seating === state.playing.seating)
      return
    setAnnouncement(describeMove(wedding, state.playing.seating, next.playing.seating, settings.showClashes))
    if (settings.showClashes && isSolved(wedding, next.playing.seating)) {
      finish(next)
      return
    }
    const madeItWorse = settings.showClashes && howManyUnhappy(wedding, next) > howManyUnhappy(wedding, state)
    playSound(madeItWorse ? 'cough' : 'chair')
    if (madeItWorse)
      haptics.buzz('warning')
  }

  /** For a player who has turned "Show clashes straight away" off. */
  function check() {
    if (isSolved(wedding, state.playing.seating)) {
      finish(state)
      return
    }
    setState({ ...state, held: null, checked: true })
    playSound('cough')
    haptics.buzz('warning')
    const broken = clueStates(wedding, state.playing.seating).filter(clue => clue === 'no').length
    setAnnouncement(`Not yet. ${broken} ${broken === 1 ? 'clue is' : 'clues are'} broken.`)
  }

  const { seating } = state.playing
  // Also offered when the table is already right, which happens if the setting was changed part way through.
  const hasSomethingToCheck = settings.showClashes ? isSolved(wedding, seating) : isFull(wedding, seating) && !state.checked

  return {
    state,
    announcement,
    isFinished,
    showsClashes,
    needsCheck: hasSomethingToCheck && !isFinished,
    check,
    canUndo: state.playing.before.length > 0 && !isFinished,
    undo: () => settle(takeBack(state)),
    tapGuest: (person: Person) => settle(tapGuest(wedding, state, person)),
    tapChair: (chair: number) => settle(tapChair(wedding, state, chair)),
    pickUp: (person: Person) => settle({ ...state, held: person }),
    putDown: () => settle({ ...state, held: null }),
    dropInto: (person: Person, chair: number) => settle(dropInto(wedding, state, person, chair)),
    dropBack: (person: Person) => settle(dropBack(wedding, state, person)),
    togglePencil: (chair: number, person: Person) => settle({ ...state, playing: togglePencil(state.playing, chair, person) }),
    whoIsIn: (chair: number) => whoIsIn(state.playing.seating, chair),
    showHint: (hint: number) => {
      settle({ ...state, held: null, playing: showHint(state.playing, hint) })
      telemetry.track('hint_used', { id: wedding.id, hint })
    },
  }
}

export type Table = ReturnType<typeof useTable>
