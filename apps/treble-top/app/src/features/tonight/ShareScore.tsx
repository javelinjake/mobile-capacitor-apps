import type { Game } from '@ld/treble-top-core'
import { shareImage } from '@ld/native'
import { resultOf, sayNight } from '@ld/treble-top-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { dateName } from '@/lib/clock'
import { drawPicture } from '@/lib/share/draw-picture'

/** Draws tonight’s score as a picture and hands it to the phone’s own share sheet. */
export function ShareScore({ date, game }: { date: string, game: Game }) {
  const toast = useToast()
  const [isDrawing, setDrawing] = useState(false)
  const result = resultOf(game)

  async function share() {
    setDrawing(true)
    try {
      const blob = await drawPicture({ date, game })
      const text = `Treble Top, ${dateName(date)}: ${result.matchesWon} of 9, ${sayNight(result, game.run.landlords)}`
      const outcome = await shareImage({ blob, filename: `treble-top-${date}.png`, title: 'Treble Top', text })
      if (outcome === 'downloaded')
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

  return <button type="button" className="btn btn-primary btn-main w-full" disabled={isDrawing} onClick={() => void share()}>Share tonight’s score</button>
}
