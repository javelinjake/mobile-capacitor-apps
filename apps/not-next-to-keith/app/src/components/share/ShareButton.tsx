import type { Result, Wedding } from '@ld/not-next-to-keith-core'
import { shareImage } from '@ld/native'
import { useToast } from '@ld/ui'
import { useRef, useState } from 'react'
import { today } from '@/lib/clock'
import { game } from '@/lib/save/game'
import { telemetry } from '@/lib/services/telemetry'
import { captionFor } from '@/lib/share/caption'
import { drawPicture } from '@/lib/share/draw-picture'
import { ShareIcon } from '../icons'
import { ShareArt } from './ShareArt'

/** "Share the damage": draws the picture and hands it to the phone's own share sheet. */
export function ShareButton({ wedding, result }: { wedding: Wedding, result: Result }) {
  const art = useRef<SVGSVGElement>(null)
  const toast = useToast()
  const [isDrawing, setDrawing] = useState(false)

  async function share() {
    if (!art.current)
      return
    setDrawing(true)
    try {
      const caption = captionFor(wedding, result, game.getView().save, today())
      const blob = await drawPicture(art.current, caption)
      const outcome = await shareImage({ blob, filename: `keith-${wedding.id}.png`, title: 'Not Next to Keith', text: `${caption.boast}. ${caption.signature}.` })
      if (outcome === 'shared')
        telemetry.track('shared', { id: wedding.id })
      else if (outcome === 'downloaded')
        toast.push('Saved the picture to your downloads.')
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
    <>
      <button type="button" className="btn btn-primary btn-main w-full" disabled={isDrawing} onClick={() => void share()}>
        <ShareIcon />
        Share the damage
      </button>
      {/* Drawn out of sight, ready to be turned into the picture. */}
      <div hidden><ShareArt ref={art} seats={wedding.seats} keithMoves={result.keithMoves} /></div>
    </>
  )
}
