import type { FactId } from '../content/facts'
import type { Motion, Save, Side, Term } from '../types'
import { byLawsFrom } from '../rules/by-laws'
import { monthsInTheChair } from '../rules/calendar'
import { currentMotion, decideCurrent, motionById, startTerm, turnPage } from '../rules/term'
import { newSave } from './new-save'

function added<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list : [...list, item]
}

/** Writes down that the motion on the table has been seen, and who brought it. */
function noteMotion(deck: Motion[], save: Save, term: Term): Save {
  if (term.ending || term.showing !== 'motion')
    return { ...save, term }
  return {
    ...save,
    term,
    regularsMet: added(save.regularsMet, currentMotion(deck, term).regular),
    lastSeen: { ...save.lastSeen, [term.current]: term.number },
  }
}

/** Writes down how a term ended, and what the next chair will inherit. */
function noteEnding(save: Save, term: Term): Save {
  if (!term.ending)
    return save
  return {
    ...save,
    term: { ...term, endingIsNew: !save.endings.includes(term.ending) },
    freeTermUsed: true,
    termsPlayed: save.termsPlayed + 1,
    bestMonths: Math.max(save.bestMonths, monthsInTheChair(term.count)),
    endings: added(save.endings, term.ending),
    byLaws: byLawsFrom(term.facts),
  }
}

/** The first term is free. After that, somebody has to have voted for you. */
export function canStand(save: Save): boolean {
  return save.bought || !save.freeTermUsed
}

/** True while there is a term to go back to. */
export function isInTheChair(save: Save): boolean {
  return save.term !== undefined && save.term.ending === undefined
}

/** Starts a term with a new seed. Walking out of one that is still going leaves nothing behind and counts for nothing. */
export function stand(deck: Motion[], save: Save, seed: number): Save {
  const term = startTerm(deck, {
    // One more than the last, finished or not: Mr Rook only welcomes a chair once.
    number: Math.max(save.termsPlayed, save.term?.number ?? 0) + 1,
    seed,
    byLaws: save.byLaws,
    lastSeen: save.lastSeen,
  })
  return noteMotion(deck, save, term)
}

/** The by-laws the last chair left behind that nobody has undone yet, for reading out at the first meeting. */
export function byLawsInForce(save: Save): FactId[] {
  return save.byLaws.filter(fact => save.term?.facts.includes(fact))
}

export function decideMotion(deck: Motion[], save: Save, side: Side): Save {
  if (!save.term || save.term.ending || save.term.showing !== 'motion')
    return save
  const term = decideCurrent(deck, save.term, side, save.lastSeen)
  return noteEnding(noteMotion(deck, save, term), term)
}

export function nextPage(deck: Motion[], save: Save): Save {
  if (!save.term || save.term.ending || save.term.showing === 'motion')
    return save
  return noteMotion(deck, save, turnPage(deck, save.term, save.lastSeen))
}

/** The motion on the table is still in the game, and there is a decision for every motion so far. */
function canGoOn(deck: Motion[], term: Term): boolean {
  return motionById(deck, term.current) !== undefined && term.decisions.length === term.count
}

/** A term that can’t go on is put down gently: one with a hole in it, or stuck on a motion since taken out of the game. */
export function mendSave(deck: Motion[], save: Save): Save {
  if (!save.term || canGoOn(deck, save.term))
    return save
  const { term: _lost, ...rest } = save
  return rest
}

/** Forgets every term, ending and by-law. What was paid for stays paid for, and the settings stay how they were. */
export function clearProgress(save: Save): Save {
  const { bought, freeTermUsed, settings, launches } = save
  return { ...newSave(), bought, freeTermUsed, settings, launches }
}
