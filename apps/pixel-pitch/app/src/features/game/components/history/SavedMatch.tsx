import { Link, useParams } from 'react-router'
import { useMatchReport } from '../../queries/use-reports'
import { FullTimeCard } from '../full-time/FullTimeCard'
import { FavouriteStar } from './FavouriteStar'
import { COMPETITION_NAME, playedDay, scoreLine } from './history-words'

import { MatchCard } from './MatchCard'

/**
 * A saved match from the history: the score and its pin, then full time as it was told, with its highlights. A match
 * the server says is gone says so, with the way back; one that cannot be reached now keeps a copy loaded before, or
 * offers to try again.
 */
export function SavedMatch() {
  const { id = '' } = useParams()
  const saved = useMatchReport(id)
  if (saved.data === null) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-muted">That match is not kept any more. Your last matches and your favourites are in the history.</p>
        <Link to="/history" className="btn btn-primary min-h-12">Back to your matches</Link>
      </div>
    )
  }
  if (!saved.data) {
    return saved.isError
      ? (
          <div className="flex flex-col gap-3">
            <p className="text-muted">This match could not be loaded. Check your connection and try again.</p>
            <button type="button" className="btn btn-primary min-h-12" disabled={saved.isFetching} onClick={() => void saved.refetch()}>Try again</button>
            <Link to="/history" className="btn btn-ghost min-h-12">Back to your matches</Link>
          </div>
        )
      : <p className="text-muted">Loading the match…</p>
  }
  const { report, favourite } = saved.data
  const title = `${report.ours.name} ${scoreLine(report)} ${report.theirs.name}`
  return (
    <div className="flex flex-col gap-3">
      <section className="flex items-center gap-2 bg-base-100 py-2 pl-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Score">
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="text-xl break-words">{title}</span>
          <span className="text-sm text-muted">{`${COMPETITION_NAME[report.competition]} · ${playedDay(report.playedAt)}`}</span>
        </span>
        <FavouriteStar id={report.id} favourite={favourite} label={title} />
      </section>
      <FullTimeCard report={report} advice={false} />
      <MatchCard report={report} />
    </div>
  )
}
