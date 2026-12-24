import type { RefObject } from 'react'
import type { FrontPageWords } from '@/lib/share/front-page'
import { shareImage } from '@ld/native'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { telemetry } from '@/lib/services/telemetry'
import { drawFrontPage } from '@/lib/share/draw-front-page'
import { ShareIcon } from './icons'

interface ShareButtonProps {
  words: FrontPageWords
  /** The drawing on the screen that goes on the front page. */
  picture: RefObject<SVGSVGElement | null>
  className: string
}

/** Sends the front page as a picture, through the phone’s own share sheet. */
export function ShareButton({ words, picture, className }: ShareButtonProps) {
  const toast = useToast()
  const [isBusy, setBusy] = useState(false)

  async function share() {
    if (!picture.current)
      return
    setBusy(true)
    try {
      const blob = await drawFrontPage(words, picture.current)
      const outcome = await shareImage({ blob, filename: `dabbling-echo-${words.id}.png`, title: 'Any Other Business', text: words.headline })
      if (outcome === 'shared' || outcome === 'downloaded')
        telemetry.track('echo_shared', { headline: words.id })
      if (outcome === 'downloaded')
        toast.push('Saved to your downloads.')
      else if (outcome === 'unavailable')
        toast.push('That didn’t send. Try again.', 'error')
    }
    catch {
      toast.push('That didn’t print. Try again.', 'error')
    }
    setBusy(false)
  }

  return (
    <button type="button" className={`btn px-3 ${className}`} disabled={isBusy} onClick={() => void share()}>
      <ShareIcon />
      Share
    </button>
  )
}
