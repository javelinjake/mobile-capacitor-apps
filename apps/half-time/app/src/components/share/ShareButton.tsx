import type { Boast } from '@/lib/share/boast'
import { shareImage } from '@ld/native'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { drawPicture } from '@/lib/share/draw-picture'
import { ShareIcon } from '../icons'

/** Draws the picture and hands it to the phone's own share sheet. */
export function ShareButton({ boast, onShared, className, children }: { boast: Boast, onShared?: () => void, className: string, children: string }) {
  const toast = useToast()
  const [isDrawing, setDrawing] = useState(false)

  async function share() {
    setDrawing(true)
    try {
      const blob = await drawPicture(boast)
      const outcome = await shareImage({ blob, filename: 'half-time.png', title: 'Half-Time', text: `${boast.title}. ${boast.line}` })
      if (outcome === 'shared')
        onShared?.()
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
    <button type="button" className={`btn ${className}`} disabled={isDrawing} onClick={() => void share()}>
      <ShareIcon />
      {children}
    </button>
  )
}
