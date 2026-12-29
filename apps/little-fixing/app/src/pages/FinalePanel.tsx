import type { PageProps } from '@/components/page-props'
import { useEffect, useMemo, useState } from 'react'
import { FilmPicture } from '@/components/Film'
import { LastScene } from '@/components/LastScene'
import { finaleFilm, lastSceneOf } from '@/features/finale'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'

/** The last scene of a village, when the last thing in it is mended, or of a chapter. Nothing here is on a clock: the words wait for you. */
export function FinalePanel({ page: { village }, shown: { save }, play }: PageProps<'finale'>) {
  const isCalm = useCalm()
  const [index, setIndex] = useState(0)
  const [{ name, lines, finale }] = useState(() => lastSceneOf(village))
  // As it was when the page opened, so nothing is set up twice.
  const [then] = useState(save)
  const createFilm = useMemo(() => finaleFilm(finale, lines, then), [finale, lines, then])
  const line = lines[index]!

  useEffect(() => {
    const { shot, who, words } = lines[index]!
    const heard = finale.heard[shot]
    if (heard)
      sound.play(heard)
    if (who)
      sound.speak(who, words)
  }, [finale, lines, index])

  return (
    <LastScene
      name={name}
      picture={<FilmPicture shot={index} isCalm={isCalm} label={finale.seen[line.shot]!} createFilm={createFilm} most={finale.most} />}
      line={line}
      comesInAs={index}
      isLast={index === lines.length - 1}
      over={finale.over}
      onNext={() => setIndex(now => Math.min(lines.length - 1, now + 1))}
      onClose={play.closePage}
    />
  )
}
