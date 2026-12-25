import type { Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { clockWords, dayName, pounds, weekday } from '@ld/little-fixing-core'
import { useCallback } from 'react'
import { printingWords, takingsLines, worthKnowing } from '@/features/board/bedtime-words'
import { MovingPicture } from '@/features/board/MovingPicture'
import { PicturePage } from '@/features/board/PicturePage'

/** The bedroom’s picture, in art pixels: the same as `ROOM_PICTURE`, which comes with the art. */
const BEDROOM = { width: 196, height: 232 }

/** A reason to stop, or not: what today came to, and what will be ready when you wake. */
export function BedtimePanel({ shown: { save }, style, play }: PageProps<'bedtime'>) {
  const takings = takingsLines(save)
  return (
    <PicturePage
      name="bedroom"
      title={`That’s ${dayName(save.day)} done.`}
      picture={(
        <>
          <Bedroom save={save} />
          <div className="lf-pictured-tags absolute inset-x-3 top-3 justify-between text-lg">
            <span className="lf-tag px-3 py-1">{`${weekday(save.day)} ${clockWords(save.minute)}`}</span>
            <span className="lf-tag px-3 py-1">{pounds(save.cash)}</span>
          </div>
        </>
      )}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={play.closePage}>Not yet</button>
          <button type="button" className="btn btn-primary flex-1" onClick={() => play.goToBed()}>Sleep until 7</button>
        </>
      )}
    >
      {takings.length > 0
        ? (
            <ul aria-label="Today’s money" className="divide-y-2 divide-base-300 border-b-2 border-base-300 text-lg">
              {takings.map(({ words, money, isOut }) => (
                <li key={words} className="flex justify-between gap-3 py-1">
                  <span>{words}</span>
                  <span className={`shrink-0 ${isOut ? 'text-error' : 'text-primary'}`}>{money}</span>
                </li>
              ))}
            </ul>
          )
        : <p className="text-lg">Nothing in and nothing out. Some days are for walking about.</p>}
      <p className="text-lg text-primary">{printingWords(save)}</p>
      {worthKnowing(save).map(words => <p key={words} className="text-lg">{words}</p>)}
    </PicturePage>
  )
}

function Bedroom({ save }: { save: Save }) {
  const getPaint = useCallback(async () => {
    const { setBedroom } = await import('@/features/board/bedroom')
    const paint = setBedroom()
    return (brush: CanvasRenderingContext2D, now: number, isCalm: boolean) => paint(brush, save, now, isCalm)
  }, [save])
  return <MovingPicture {...BEDROOM} label="You, asleep in your room, with the lamp on and the cat on the rug" getPaint={getPaint} />
}
