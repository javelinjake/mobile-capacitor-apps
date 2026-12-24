import type { FactId } from '../content/facts'
import { CONFIG } from '../config'
import { CONTRADICTIONS } from '../content/endings'

/** Adds a fact to the end of the list. A fact that was already true moves to the end, because it is news again. */
export function addFact(facts: FactId[], fact: FactId | undefined): FactId[] {
  if (!fact)
    return facts
  return [...facts.filter(known => known !== fact), fact]
}

export function removeFact(facts: FactId[], fact: FactId | undefined): FactId[] {
  return fact ? facts.filter(known => known !== fact) : facts
}

/** What the next chair inherits: the last few facts of the term. */
export function byLawsFrom(facts: FactId[]): FactId[] {
  return facts.slice(-CONFIG.byLaws)
}

/** The first pair of by-laws that can’t both be true, if there is one. */
export function contradictionIn(facts: FactId[]): [FactId, FactId] | undefined {
  return CONTRADICTIONS.find(([one, other]) => facts.includes(one) && facts.includes(other))
}
