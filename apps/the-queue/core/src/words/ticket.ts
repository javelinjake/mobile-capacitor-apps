import type { Ticket } from '../save/save'
import { ENDING } from '../numbers'
import { inFull } from './numbers'
import { writeThoughts } from './sentences'
import { writeDuration } from './time'

/** "No. 70,000,001": the next one after everybody in the world who queues. */
export function writeTicketNumber(): string {
  return `No. ${inFull(ENDING.ticketNumber)}`
}

/** What it says on the ticket. Without a rumour, there's nothing they thought it was. */
export function ticketRows({ wanted, waited, rumours }: Ticket): { label: string, value: string }[] {
  return [
    { label: 'Wanted', value: wanted || 'Nothing, thanks' },
    { label: 'Waited', value: writeDuration(waited) },
    ...(rumours.length > 0 ? [{ label: 'Thought it was', value: writeThoughts(rumours) }] : []),
  ]
}
