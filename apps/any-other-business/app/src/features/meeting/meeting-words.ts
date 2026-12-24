import type { Lean, Motion, Term } from '@ld/any-other-business-core'
import { CONFIG, itemOf, METERS, monthName, monthOf, regular } from '@ld/any-other-business-core'
import { METER_NAMES } from '@/lib/meter-names'
import { capitalised, numberInWords } from '@/lib/words'

/** “March meeting, item 4 of 4”. */
export function headingOf(count: number): string {
  return `${monthName(monthOf(count))} meeting, item ${itemOf(count)} of ${CONFIG.motionsAMonth}`
}

function timeInTheChair(count: number): string {
  const months = monthOf(count) + 1
  return months === 1 ? 'Your first month in the chair' : `${capitalised(numberInWords(months))} months in the chair`
}

interface FootLineOptions {
  /** How far the card is being dragged, if it is. */
  lean?: Lean
  buttonsOnly: boolean
  /** The very first motion of the very first term. */
  isWelcome: boolean
}

/** The line under the buttons: what letting go would do, how to vote for the first time, or how long it’s been. */
export function footLine(count: number, { lean, buttonsOnly, isWelcome }: FootLineOptions): string {
  if (lean) {
    const verb = lean.side === 'yes' ? 'approve' : 'reject'
    const doing = isWelcome ? 'accept' : verb
    return lean.decides ? `Let go to ${doing}` : `Keep going to ${doing}`
  }
  if (isWelcome)
    return buttonsOnly ? 'Press a button to decide' : 'Drag the card left or right to decide'
  return timeInTheChair(count)
}

/** “Ducks 92, nearly full”. */
function meterInWords(name: string, value: number): string {
  if (value <= CONFIG.nearEnd)
    return `${name} ${value}, nearly empty`
  return value >= CONFIG.meters.full - CONFIG.nearEnd ? `${name} ${value}, nearly full` : `${name} ${value}`
}

/** What a screen reader says when a motion is brought: who, what, and how things stand. */
export function motionInWords(motion: Motion, term: Term): string {
  const { name, role } = regular(motion.regular)
  const meters = METERS.map(meter => meterInWords(METER_NAMES[meter], term.meters[meter])).join(', ')
  return `${name}, ${role}. ${motion.text} ${meters}.`
}
