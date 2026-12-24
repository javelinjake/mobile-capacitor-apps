import type { Save, Wedding } from '@ld/not-next-to-keith-core'
import { archiveTitle, coupleNames, finishedSeating, isDaily, isUnderWay, pickUpWhereLeft } from '@ld/not-next-to-keith-core'
import { useNavigate } from 'react-router'
import { KeithBust } from '@/components/faces/KeithBust'
import { ShareButton } from '@/components/share/ShareButton'
import { MIDDLE } from '@/components/table/geometry'
import { TablePicture } from '@/components/table/TablePicture'
import { dateName, weekdayName } from '@/lib/clock'
import { solvedPlace, weddingPlace } from '@/lib/places'

function whenAndHowMany(wedding: Wedding): string {
  const when = isDaily(wedding.id) ? `${weekdayName(wedding.id)} ${dateName(wedding.id)}` : archiveTitle(wedding.id) ?? 'A small wedding to start'
  return `${when}, ${wedding.seats} guests`
}

/** Keith, in the middle of an empty table, already here. */
function KeithWaiting() {
  return <g transform={`translate(${MIDDLE.x} ${MIDDLE.y - 14}) scale(0.62)`}><KeithBust /></g>
}

/** The one big thing on the home screen: the wedding to play now, or how today's turned out. */
export function WeddingCard({ wedding, save }: { wedding: Wedding, save: Save }) {
  const navigate = useNavigate()
  const result = save.solved[wedding.id]
  const hasStarted = isUnderWay(save, wedding)
  const seating = result ? finishedSeating(wedding) : pickUpWhereLeft(save, wedding).seating
  const couple = coupleNames(wedding.couple)

  return (
    <section className="rounded-[1.75rem] bg-base-100 p-3.5 text-base-content" aria-label={result ? 'Today’s wedding, done' : 'The next wedding'}>
      <button
        type="button"
        className="flex h-[clamp(11rem,31dvh,16.4rem)] w-full items-center justify-center overflow-hidden rounded-[1.25rem] bg-light-marquee pb-1 pt-3"
        aria-label={result ? 'See how it went' : `Open ${couple}’s table`}
        onClick={() => void navigate(result ? solvedPlace(wedding.id) : weddingPlace(wedding.id))}
      >
        <TablePicture wedding={wedding} seating={seating} names={false} featureNames={false} finished={result !== undefined}>
          {result || hasStarted ? null : <KeithWaiting />}
        </TablePicture>
      </button>
      <h2 className="ld-display mt-3 text-[1.625rem]">{couple}</h2>
      <p className="mb-3 mt-1 text-base text-ink">{result ? 'All done. Nobody’s crying.' : whenAndHowMany(wedding)}</p>
      {result
        ? <ShareButton wedding={wedding} result={result} />
        : (
            <button type="button" className="btn btn-primary btn-main w-full" onClick={() => void navigate(weddingPlace(wedding.id))}>
              {hasStarted ? 'Carry on' : 'Seat them'}
            </button>
          )}
    </section>
  )
}
