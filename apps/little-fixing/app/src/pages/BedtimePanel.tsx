import type { Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { BEDTIME, dayName, isAnythingWaiting, isCatIn, isOnlyKerbDay, pounds, sitDown, sleepsInUntil, told, village } from '@ld/little-fixing-core'
import { useCallback } from 'react'
import { printingWords, takingsLines, worthKnowing } from '@/features/board/bedtime-words'
import { MovingPicture } from '@/features/board/MovingPicture'
import { PicturePage } from '@/features/board/PicturePage'
import { TimeTag } from '@/features/handheld/Status'

/** The bedroom’s picture, in art pixels: the same as `ROOM_PICTURE`, which comes with the art. */
const BEDROOM = { width: 196, height: 232 }

/**
 * A reason to stop, or not: what today came to, and what will be ready when you wake. When nobody needs anything for a
 * while the bed offers to sleep in until they do, and then the page is there by day as well.
 */
export function BedtimePanel({ shown: { save }, style, play }: PageProps<'bedtime'>) {
  const until = sleepsInUntil(village, save)
  const isLate = save.minute >= BEDTIME
  const keeps = isAnythingWaiting(village, save)
  return (
    <PicturePage
      name="bedroom"
      title={isLate ? `That’s ${dayName(save.day)} done.` : keeps ? 'Nothing that won’t keep.' : takingsLines(save).length > 0 ? 'Nothing else on today.' : 'Nothing on today.'}
      picture={(
        <>
          <Bedroom save={save} />
          <div className="lf-pictured-tags absolute inset-x-3 top-3 justify-between text-lg">
            <TimeTag save={save} />
            <span className="lf-tag px-3 py-1">{pounds(save.cash)}</span>
          </div>
        </>
      )}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={play.closePage}>Not yet</button>
          {isLate
            ? <button type="button" className={`btn flex-1 px-2 ${until ? 'btn-outline' : 'btn-primary'}`} onClick={() => play.goToBed()}>Sleep until 7</button>
            : <button type="button" className="btn btn-outline flex-1" onClick={() => play.act(sitDown)}>Just sit down</button>}
          {until ? <button type="button" className="btn btn-primary w-full" onClick={() => play.goToBed('slept-in')}>{`Sleep in until ${told.untilWhen(save.day, until)}`}</button> : null}
        </>
      )}
    >
      {until ? <p className="text-lg">{told.sleepInUntil(save.day, until, keeps, isOnlyKerbDay(village, save, until))}</p> : null}
      {isLate ? <Today save={save} /> : null}
    </PicturePage>
  )
}

/** What today came to, and what the night will bring. */
function Today({ save }: { save: Save }) {
  const takings = takingsLines(save)
  return (
    <>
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
    </>
  )
}

function Bedroom({ save }: { save: Save }) {
  const getPaint = useCallback(async () => {
    const { setBedroom } = await import('@/features/board/bedroom')
    const paint = setBedroom(save)
    return (brush: CanvasRenderingContext2D, now: number, isCalm: boolean) => paint(brush, save, now, isCalm)
  }, [save])
  const cat = `the cat on the ${isCatIn(save) ? 'end of the bed' : 'rug'}`
  const label = save.minute >= BEDTIME ? `You, asleep in your room, with the lamp on and ${cat}` : `Your room by day, with the bed made and ${cat}`
  return <MovingPicture {...BEDROOM} label={label} getPaint={getPaint} />
}
