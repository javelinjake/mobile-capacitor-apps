import type { CustomerView, Happened } from '@ld/flea-market-core'
import { lastWords } from '@ld/flea-market-core'

/** How some haggling ended, with the customer as they were just before. */
export interface Outcome {
  happened: Extract<Happened, { kind: 'sold' | 'gone' }>
  customer: CustomerView
  /** More than this person has ever paid before. */
  isRecord: boolean
}

export const wordsAtTheEnd = ({ happened, customer }: Outcome) => lastWords(customer.who, happened.kind === 'sold' ? 'yes' : 'gone', happened.customer)
