import type { Scoop } from '@ld/high-tide-core'
import type { Ground } from '@/lib/ground'
import { isIos, isNativePlatform, shareFiles } from '@ld/native'
import { useToast } from '@ld/ui'
import { BeachPicture } from '@/components/beach/BeachPicture'
import { PlayIcon } from '@/components/icons'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { CLIP } from '@/lib/clip/clip-frames'
import { nameForCounts } from '@/lib/ground'
import { linkTo } from '@/lib/links'
import { beachFromAMatePlace, dailyPlace } from '@/lib/places'
import { telemetry } from '@/lib/services/telemetry'
import { useGoBack } from '@/lib/use-go-back'
import { clipWords } from '@/lib/words'
import { useClip } from './use-clip'

const THUMB = 'aspect-square rounded-[0.875rem] border-4 border-white'

/** The last tide on a beach, as six seconds to send to somebody. */
export function ClipScreen({ ground, scoops, goes }: { ground: Ground, scoops: readonly Scoop[], goes: number }) {
  const { beach } = ground
  const goBack = useGoBack()
  const toast = useToast()
  const { canvasRef, state, files, ending, moments, play } = useClip(beach, scoops, goes)
  const words = clipWords(ending)
  const link = linkTo(ground.kind === 'daily' ? dailyPlace(ground.date) : beachFromAMatePlace(ground.id))
  const isClip = files?.length === 1

  async function send(withWords: boolean) {
    if (!files)
      return
    const text = [words, link ? `Your turn: ${link}` : `${beach.name}, on High Tide.`].join(' ')
    const outcome = await shareFiles(files, withWords ? { text } : {})
    if (outcome === 'shared' || outcome === 'downloaded')
      telemetry.track('clip_shared', { beach: nameForCounts(ground), stood: ending.left > 0 })
    if (outcome === 'downloaded')
      toast.push(isClip ? 'Saved. It’s in your downloads.' : 'Saved. They’re in your downloads.')
    else if (outcome === 'unavailable')
      toast.push('That didn’t go. Try again.', 'error')
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Share the clip" onBack={goBack} />
      <ScreenBody>
        <div className="relative mx-auto aspect-[9/16] h-[44dvh] min-h-[11rem] short:h-[34dvh] shrink-0 overflow-hidden rounded-[1.75rem] border-[6px] border-white bg-panel-deep">
          <canvas ref={canvasRef} width={CLIP.width} height={CLIP.height} role="img" aria-label={`${beach.name}. ${words}`} className="h-full w-full" />
          {state === 'ready' ? <button type="button" aria-label="Play the clip" className="btn absolute left-1/2 top-1/2 h-[4.75rem] w-[4.75rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white p-0 text-ink shadow-none" onClick={play}><PlayIcon /></button> : null}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2.5" aria-hidden="true">
          {moments.map(step => <BeachPicture key={step} beach={beach} scoops={scoops} goes={goes} steps={step} className={THUMB} />)}
        </div>
        <p className="mb-3 mt-2.5 text-[1.1875rem] leading-snug">
          {files && !isClip ? 'This phone can’t make a clip, so it’s these three pictures instead.' : 'Six seconds, no sound needed.'}
          {link ? ' The link opens the same beach, without your digging on it.' : ''}
        </p>
        <div className="mt-auto flex shrink-0 flex-col items-center gap-1">
          <button type="button" className="btn btn-secondary w-full" disabled={!files} onClick={() => void send(true)}>{files ? 'Share' : 'Making the clip'}</button>
          <button type="button" className="btn btn-link" disabled={!files} onClick={() => void send(false)}>{isNativePlatform() && isIos() ? 'Save to photos' : 'Save it'}</button>
        </div>
      </ScreenBody>
    </Screen>
  )
}
