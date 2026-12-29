import type { Held, Thing } from '../goods/things'
import type { PersonId } from '../people/types'
import type { Customer, Day } from './types'
import { isSame } from '../goods/things'
import { HAGGLE, STALL } from '../numbers'
import { LINES_OF } from '../people/lines'
import { inPounds } from '../words/words'
import { priceRange } from './play'

/** What anybody standing at the stall can see of a customer. Their top price and their patience are not in it. */
export interface CustomerView {
  id: number
  who: PersonId
  wants: Thing
  usual: number
  offer: number
  /** How much they have come up since they started. */
  cameUp: number
  /** What they are saying. */
  says: string
  isCross: boolean
  goesLeft: number
  /** The first space with what they want in it, or null if you haven’t got one. */
  readyAt: number | null
  /** Where the slider can go. Both come from the offer and the usual price. */
  slider: { least: number, most: number, start: number, step: number }
}

/** Everything the stall’s screen can draw. */
export interface StallView {
  number: number
  takings: number
  van: number
  board: readonly (Held | null)[]
  /** Spaces still full of boxes. */
  boxes: number
  here: readonly (CustomerView | null)[]
  sold: number
  walked: number
  /** Nothing has come out of the van yet. */
  isUntouched: boolean
}

const SLIDER_STEPS = { small: { under: 10, step: 0.5 }, middling: { under: 40, step: 1 }, large: { step: 5 } } as const

/** How far one notch of the slider goes: 50p for cheap things, £1 for middling ones, then £5. */
function sliderStep(usual: number): number {
  const { small, middling, large } = SLIDER_STEPS
  return (usual < small.under ? small : usual < middling.under ? middling : large).step
}

/** Rounded to a notch counted from the end of the slider they start at, which is where the browser counts from. */
const toNotch = (price: number, least: number, step: number) => least + Math.round((price - least) / step) * step

function sliderFor(customer: Customer): CustomerView['slider'] {
  const { least, most } = priceRange(customer)
  const step = sliderStep(customer.usual)
  return { least, most, step, start: Math.min(most, Math.max(least, toNotch(customer.usual * HAGGLE.sliderStart, least, step))) }
}

const wasSilly = ({ asked, top }: Customer) => (asked.at(-1) ?? 0) > top * HAGGLE.silly

function whatTheySay(customer: Customer, isCross: boolean): string {
  const { who, asked, opener, id, offer } = customer
  if (asked.length === 0)
    return LINES_OF[who].first[opener]!
  const lines = LINES_OF[who][isCross ? 'cross' : 'more']
  return lines[(id + asked.length) % lines.length]!.replace('{offer}', inPounds(offer))
}

/** What they say when it is sold, and when they have had enough. */
export function lastWords(who: PersonId, how: 'yes' | 'gone', customer: number): string {
  const { yes, gone } = LINES_OF[who]
  return how === 'gone' ? gone : yes[customer % yes.length]!
}

/** Names each thing it copies, so nothing secret can come along by accident. */
function lookAtCustomer(customer: Customer, board: Day['board']): CustomerView {
  const { id, who, wants, usual, offer, goesLeft } = customer
  const isCross = wasSilly(customer)
  const readyAt = board.findIndex(held => held !== null && isSame(held, wants))
  return {
    id,
    who,
    wants,
    usual,
    offer,
    cameUp: offer - customer.firstOffer,
    says: whatTheySay(customer, isCross),
    isCross,
    goesLeft,
    readyAt: readyAt < 0 ? null : readyAt,
    slider: sliderFor(customer),
  }
}

export function lookAtDay(day: Day): StallView {
  return {
    number: day.number,
    takings: day.takings,
    van: day.van,
    board: day.board,
    boxes: STALL.spaces - day.hall.spaces,
    here: day.here.map(customer => customer && lookAtCustomer(customer, day.board)),
    sold: day.sold.length,
    walked: day.walked,
    isUntouched: day.moves === 0,
  }
}
