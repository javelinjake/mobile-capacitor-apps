import type { CSSProperties } from 'react'
import type { PageProps } from '@/components/page-props'
import { pounds } from '@ld/little-fixing-core'
import { useDialogFocus } from '@ld/react-utils'
import { useId, useRef } from 'react'
import { TimeTag } from '@/features/handheld/Status'
import { Painting } from '@/features/phone/Painting'
import { useTicket } from '@/features/phone/use-ticket'
import { paintTicket } from '@/world/art/scenes/ticket'

/** Len holds out the one ticket there is. The price is the store's own words, and saying no is as easy as saying yes. */
export function TicketPanel({ shown: { save }, style, play }: PageProps<'ticket'>) {
  const titleId = useId()
  const dialog = useRef<HTMLElement>(null)
  useDialogFocus(true, dialog, play.closePage)
  const { main, says, isBusy, find } = useTicket(play)
  return (
    <section
      ref={dialog}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="lf-page lf-ticket absolute z-30 overflow-hidden rounded-box bg-base-100 outline-none"
      style={{ ...style, '--bleed-bottom': `${Number(style.paddingBottom ?? 0)}px` } as CSSProperties}
    >
      <div className="lf-ticket-sides">
        <div className="lf-ticket-picture">
          <Painting
            paint={paintTicket}
            label="The mended tram at its stop, at sunset. Len holds out a ticket. Bex, Wren and the cat wait."
            className="absolute inset-0"
          />
          <p className="lf-ticket-tags">
            <TimeTag save={save} />
            <span className="lf-tag px-3 py-1">{pounds(save.cash)}</span>
          </p>
        </div>
        <div className="lf-ticket-words">
          <div className="lf-more min-h-0 overflow-y-auto overscroll-contain">
            <h1 id={titleId} className="text-3xl leading-none">One ticket, for good</h1>
            <p className="text-lg">It opens the harbour and everywhere past it, and every new chapter we add. One price, once.</p>
            <p className="text-lg text-base-content/80">No adverts, and nothing else to buy. The high street stays free.</p>
          </div>
          <div className="lf-foot grid grid-cols-2 gap-2">
            <p role="status" className="lf-ticket-says col-span-2">{says}</p>
            <button type="button" className="btn btn-accent lf-big col-span-2" disabled={main.isShut} onClick={main.onPress}>{main.words}</button>
            <button type="button" className="btn btn-outline lf-big" onClick={play.closePage}>Not today</button>
            <button type="button" className="btn btn-outline lf-big" disabled={isBusy} onClick={find}>I have one</button>
          </div>
        </div>
      </div>
    </section>
  )
}
