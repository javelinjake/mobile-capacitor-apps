import type { Ticket as TicketDetails } from '@ld/the-queue-core'
import { ticketRows, writeTicketNumber } from '@ld/the-queue-core'
import { Person } from './Person'
import { ON_THE_TICKET } from './person-shapes'

/** The ticket, and her stamp once it has come down. */
export function Ticket({ ticket, stamp }: { ticket: TicketDetails, stamp: 'none' | 'coming-down' | 'down' }) {
  return (
    <div className="relative -rotate-[1.5deg] bg-white p-5 pb-6 text-ink short:py-3.5">
      <header className="flex items-baseline justify-between pb-2.5">
        <p className="text-2xl font-black leading-none">The Queue</p>
        <p className="text-[1.0625rem] font-bold leading-none">{writeTicketNumber()}</p>
      </header>
      <dl>
        {ticketRows(ticket).map(({ label, value }) => (
          <div key={label} className="border-t-[3px] border-ink py-2.25 short:py-1">
            <dt className="text-base font-bold leading-[1.15]">{label}</dt>
            <dd className="text-[1.5625rem] font-black leading-[1.15] tracking-[-0.03em] break-words short:text-[1.3125rem]">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="border-t-[3px] border-ink pt-3.5">
        <svg viewBox="0 0 294 58" className="block w-full" role="img" aria-label="People queueing">
          {ON_THE_TICKET.map((look, index) => <Person key={look + String(index)} look={look} x={16 + index * 26.5} y={56} scale={0.95} />)}
        </svg>
      </div>
      {stamp === 'none'
        ? null
        : (
            <p className={`absolute -bottom-7 right-7.5 w-[min(14.75rem,80%)] -rotate-[7.5deg] rounded-[0.625rem] border-[7px] border-door bg-white/90 px-1.5 pb-1.25 pt-2.25 text-center text-[min(1.9375rem,8.5vw)] font-black uppercase leading-none tracking-[-0.02em] text-door ${stamp === 'coming-down' ? 'stamps' : ''}`}>
              Join the back
            </p>
          )}
    </div>
  )
}
