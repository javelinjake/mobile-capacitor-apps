import type { Ticket } from '@ld/the-queue-core'
import { shareImage } from '@ld/native'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { drawTicket } from '@/lib/share/draw-ticket'
import { ShareIcon } from './icons'

/** Draws the ticket and hands it to the phone's own share sheet. It's the only way what they typed ever leaves the phone. */
export function ShareTicketButton({ ticket }: { ticket: Ticket }) {
  const toast = useToast()
  const [isDrawing, setDrawing] = useState(false)

  async function share() {
    setDrawing(true)
    try {
      const outcome = await shareImage({ blob: await drawTicket(ticket), filename: 'my-ticket.png', title: 'The Queue' })
      if (outcome === 'downloaded')
        toast.push('Saved your ticket as a picture.')
      else if (outcome === 'unavailable')
        toast.push('That didn’t share. Try again in a moment.', 'error')
    }
    catch {
      toast.push('That didn’t share. Try again in a moment.', 'error')
    }
    finally {
      setDrawing(false)
    }
  }

  return (
    <button type="button" className="btn btn-accent min-h-16 text-[1.4375rem] font-black" disabled={isDrawing} onClick={() => void share()}>
      <ShareIcon />
      Share my ticket
    </button>
  )
}
