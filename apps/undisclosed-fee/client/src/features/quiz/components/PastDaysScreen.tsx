import type { PastDayEntry } from '@ld/undisclosed-fee-core'
import { ListGroup, ListItem, ScreenContent } from '@ld/mobile-ui'
import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { usePastDays } from '../../../hooks/use-game'
import { dayLabel } from '../../../utils/day-label'
import { formatError } from '../../../utils/format-error'

/** What a row says under the date, the word on its right, and where it goes. Days that cannot be played have none. */
function rowOf(entry: PastDayEntry): { note: string, action: string, to: string, play: boolean } | null {
  const spend = entry.totalSpend === null ? '' : formatFee(entry.totalSpend)
  switch (entry.status) {
    case 'open':
      return { note: 'Missed', action: 'Play it', to: `/past/${entry.day}/play`, play: true }
    case 'started':
      return { note: `Started · ${spend} so far`, action: 'Play on', to: `/past/${entry.day}/play`, play: true }
    case 'played':
      return { note: `Played · ${spend}`, action: 'See it', to: `/summary/${entry.day}`, play: false }
    case 'past-played':
      return { note: `Played late · ${spend} · doesn't count`, action: 'See it', to: `/past/${entry.day}`, play: false }
    default:
      return null
  }
}

/**
 * The Past days tab: the closed days of the last week. One the player missed can be played late: the same five and
 * the same clock, for nothing. It never reaches a table, a profile or a mate's screen.
 */
export function PastDaysScreen() {
  const { data, error, isPending } = usePastDays()
  const rows = (data?.days ?? []).flatMap((entry) => {
    const row = rowOf(entry)
    return row ? [{ entry, row }] : []
  })
  return (
    <>
      <WindowHeader title="Past days" home={false} />
      <ScreenContent>
        <div className="flex flex-col gap-4">
          <p className="text-lg text-base-content/70">Missed a day? Play it late. Same five, same clock, one go. It doesn't count: no table or record changes.</p>
          {isPending ? <LoadingState inline message="Finding past days…" /> : null}
          {!isPending && !data ? <ErrorState title="Could not load past days" body={formatError(error)} /> : null}
          {data && rows.length === 0 ? <EmptyState title="No past days yet" body="Each day's five land here once the day has closed." /> : null}
          {rows.length > 0
            ? (
                <ListGroup label="Past days">
                  {rows.map(({ entry, row }) => (
                    <ListItem
                      key={entry.day}
                      to={row.to}
                      title={<span className="ld-display text-2xl leading-none">{dayLabel(entry.day)}</span>}
                      subtitle={<span className="ld-label">{row.note}</span>}
                      end={<span className={`ld-display px-3 py-1 text-lg ${row.play ? 'bg-primary text-primary-content' : 'text-base-content/70'}`}>{row.action}</span>}
                    />
                  ))}
                </ListGroup>
              )
            : null}
        </div>
      </ScreenContent>
    </>
  )
}
