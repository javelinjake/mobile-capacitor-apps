import type { PageProps } from '@/components/page-props'
import { theLight } from '@ld/little-fixing-core'
import { useEffect, useState } from 'react'
import { LastScene } from '@/components/LastScene'
import { EndingPicture } from '@/features/ending/EndingPicture'
import { LENS_SECONDS, SHOT } from '@/features/ending/shots'
import { useCalm } from '@/lib/use-calm'

/** What is in the picture, for anybody who cannot see it. The words say the rest. */
const SEEN = [
  'The great lens at the top of the lighthouse, in the dark. The lamp behind it is coming up.',
  'The lighthouse at night, lit for the first time in years.',
  'The village at night with the light going over it: the harbour, the pier, the allotments, and your house with one window lit.',
  'The harbour at night. The red boat is leaving with its lamp lit, and there are lights along the horizon.',
  'Len, Bex, you and Ida at the rail at the top of the lighthouse, with the lamp behind you.',
]
const LAST = theLight.length

/** The light comes back on. Nothing here is on a clock but the lamp: the words wait for you. */
export function EndingPanel({ play }: PageProps<'ending'>) {
  const isCalm = useCalm()
  const [shot, setShot] = useState<number>(SHOT.lens)
  useEffect(() => {
    if (shot !== SHOT.lens)
      return
    const wait = setTimeout(() => setShot(now => Math.max(now, 1)), LENS_SECONDS * 1000)
    return () => clearTimeout(wait)
  }, [shot])

  return (
    <LastScene
      name="The light"
      picture={<EndingPicture shot={shot} isCalm={isCalm} label={SEEN[Math.min(shot, SEEN.length - 1)]!} />}
      line={shot > SHOT.lens ? theLight[shot - 1]! : null}
      isLast={shot === LAST}
      over="Down to the tram"
      onNext={() => setShot(now => Math.min(LAST, now + 1))}
      onClose={play.closePage}
    />
  )
}
