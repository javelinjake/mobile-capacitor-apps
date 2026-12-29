import { countOf, JOBS } from '@ld/flea-market-core'
import { shareImage } from '@ld/native'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { useSave } from '@/lib/save/game'
import { drawHall } from '@/lib/share/draw-hall'

/** Draws the hall as it stands and hands it to the phone’s own share sheet. */
export function ShareHall({ isQuiet = false }: { isQuiet?: boolean }) {
  const toast = useToast()
  const { day, jobsDone, soldTo, openedOn } = useSave()
  const [isDrawing, setDrawing] = useState(false)

  async function share() {
    setDrawing(true)
    try {
      const took = openedOn === null ? null : `It took me ${countOf(openedOn, 'day')}.`
      const blob = await drawHall({ day, jobsDone, soldTo, words: took ?? `${jobsDone} of ${JOBS.length} jobs done.` })
      const outcome = await shareImage({ blob, filename: 'flea-market.png', title: 'Flea Market', text: took ? `The doors are open. ${took}` : 'My market hall, so far.' })
      if (outcome === 'downloaded')
        toast.push('Saved the picture to your downloads.')
      else if (outcome === 'unavailable')
        toast.push('That didn’t send. Try again in a moment.', 'error')
    }
    catch {
      toast.push('That didn’t send. Try again in a moment.', 'error')
    }
    finally {
      setDrawing(false)
    }
  }

  return <button type="button" className={isQuiet ? 'btn btn-ghost btn-words mx-auto mt-1.5 flex' : 'btn btn-primary btn-main w-full'} disabled={isDrawing} onClick={() => void share()}>Send a picture of the hall</button>
}
