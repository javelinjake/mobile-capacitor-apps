import type { Customer } from './types'
import { HAGGLE } from '../numbers'
import { tidy } from './prices'

export type Answer = 'sold' | 'more' | 'cross' | 'gone'

/** Two sums that ought to be the same can differ in the last decimal place. Their top must never be missed by that. */
const CRUMB = 0.01

/** A price is asked, and they take it, come up a bit, or walk off. */
export function ask(customer: Customer, price: number): { answer: Answer, customer: Customer } {
  const { top, offer } = customer
  const asked = [...customer.asked, price]
  if (price <= top + CRUMB)
    return { answer: 'sold', customer: { ...customer, asked } }

  const isSilly = price > top * HAGGLE.silly
  let patience = customer.patience - (isSilly ? HAGGLE.sillyCosts : HAGGLE.tooMuch)
  if (patience <= 0) {
    const isFirstPrice = asked.length === 1
    if (!isFirstPrice || price > top * HAGGLE.unforgivable)
      return { answer: 'gone', customer: { ...customer, asked, patience: 0 } }
    // One mistake with each of them is free.
    patience = 1
  }

  const better = Math.max(offer, tidy(offer + (top - offer) * HAGGLE.comesUp))
  return { answer: isSilly ? 'cross' : 'more', customer: { ...customer, asked, patience, offer: better } }
}
