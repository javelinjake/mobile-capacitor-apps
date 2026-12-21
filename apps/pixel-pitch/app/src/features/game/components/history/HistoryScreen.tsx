import type { HistoryFilter, ReportSummary } from '@ld/pixel-pitch-core'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useGameConfig } from '../../queries/use-game'
import { useReportPage } from '../../queries/use-reports'
import { SubTabs } from '../SubTabs'
import { ClubRecords } from './ClubRecords'
import { FavouriteStar } from './FavouriteStar'
import { COMPETITION_NAME, playedDay, RESULT_STYLE, RESULT_WORD, scoreLine } from './history-words'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'league', label: 'League' },
  { value: 'cups', label: 'Cups' },
  { value: 'gauntlet', label: 'Gauntlet' },
  { value: 'friendlies', label: 'Friendlies' },
  { value: 'favourites', label: 'Favourites' },
] as const satisfies ReadonlyArray<{ value: HistoryFilter, label: string }>

const EMPTY: Record<HistoryFilter, string> = {
  all: 'No matches saved yet. Every match you play from now on is kept here.',
  league: 'No league matches saved yet.',
  cups: 'No cup ties saved yet.',
  gauntlet: 'No Gauntlet matches saved yet.',
  friendlies: 'No friendlies saved yet.',
  favourites: 'Tap the star on a match to keep it here for good.',
}

/** One saved match: both clubs, the score and result, the competition and day, the moment that mattered, the pin. */
function HistoryRow({ row }: { row: ReportSummary }) {
  const title = `${row.ours.name} ${scoreLine(row)} ${row.theirs.name}`
  return (
    <li className="flex min-h-16 items-center gap-1 bg-base-100 pl-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
      <Link to={`/history/${encodeURIComponent(row.id)}`} className="flex min-w-0 flex-1 items-center gap-2.5 py-2">
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate">{`v ${row.theirs.name}`}</span>
          <span className="truncate text-xs text-muted">{`${COMPETITION_NAME[row.competition]} · ${playedDay(row.playedAt)}`}</span>
          <span className="truncate text-sm text-accent">{row.key?.label ?? '\u00A0'}</span>
        </span>
        <span className="font-bold tabular-nums">{scoreLine(row)}</span>
        <span className={`w-7 text-center font-bold ${RESULT_STYLE[row.result]}`} aria-hidden="true">{row.result[0].toUpperCase()}</span>
        <span className="sr-only">{`, ${RESULT_WORD[row.result]}`}</span>
      </Link>
      <FavouriteStar id={row.id} favourite={row.favourite} label={title} />
    </li>
  )
}

/** One page of the history, then the next once asked for: each page is its own cached query, so all of it opens offline. */
function HistoryPage({ filter, page }: { filter: HistoryFilter, page: number }) {
  const query = useReportPage(filter, page)
  const [more, setMore] = useState(false)
  if (!query.data) {
    if (query.isError)
      return <p className="text-muted">{page === 1 ? 'Your matches could not be loaded. They appear here once you are back online.' : 'The rest could not be loaded. Try again when you are online.'}</p>
    return <p className="text-muted">Loading matches…</p>
  }
  if (page === 1 && query.data.reports.length === 0)
    return <p className="text-muted">{EMPTY[filter]}</p>
  return (
    <>
      <ul className="flex flex-col gap-1.5">
        {query.data.reports.map(row => <HistoryRow key={row.id} row={row} />)}
      </ul>
      {query.data.hasMore
        ? (more
            ? <HistoryPage filter={filter} page={page + 1} />
            : <button type="button" className="btn btn-outline min-h-12 w-full" onClick={() => setMore(true)}>Older matches</button>)
        : null}
    </>
  )
}

/**
 * The club's saved matches, newest first, filtered by competition or favourites (`?filter=`). The newest
 * `matchday.history.keep` are kept; favourites are kept for good, up to `matchday.history.favourites`.
 */
export function HistoryScreen() {
  const config = useGameConfig()
  const [search, setSearch] = useSearchParams()
  const filter: HistoryFilter = FILTERS.find(entry => entry.value === search.get('filter'))?.value ?? 'all'
  const { keep, favourites } = config.matchday.history
  return (
    <div className="flex flex-col gap-3">
      <ClubRecords />
      <SubTabs tabs={FILTERS} value={filter} onChange={next => setSearch(next === 'all' ? {} : { filter: next }, { replace: true })} label="Match history" />
      <p className="text-sm text-muted">{`Your last ${keep} matches are kept, and up to ${favourites} favourites for good.`}</p>
      <HistoryPage key={filter} filter={filter} page={1} />
    </div>
  )
}
