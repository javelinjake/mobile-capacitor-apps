import { ErrorState, LoadingState } from '@ld/ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { SigningList } from '../../../components/game/SigningList'
import { useReveal } from '../../../hooks/use-game'
import { formatError } from '../../../utils/format-error'

/**
 * One member's five for today, for the sheet a row of the table opens. It reads the league's reveal, which the server
 * only gives to a member who has finished the day, so it is mounted only once the player has.
 */
export function MateAnswers({ leagueId, userId }: { leagueId: string, userId: string }) {
  const { data, error, isPending } = useReveal(leagueId)
  if (isPending)
    return <LoadingState message="Opening the envelope…" />
  const member = data?.members.find(m => m.userId === userId)
  if (!data || !member)
    return <ErrorState title="Could not load their answers" body={formatError(error)} />
  if (!data.unlocked)
    return <p className="text-lg">Play today's five to see everyone's answers.</p>
  const signings = data.questions.flatMap((question) => {
    const cell = question.cells[userId]
    return cell ? [{ index: question.index, name: cell.panic === 'timeout' || cell.panic === 'skip' ? null : cell.name, fee: cell.fee, band: cell.band, miss: cell.miss }] : []
  })
  return (
    <div className="flex flex-col gap-3">
      <SigningList label={`${member.name}'s signings today`} signings={signings} compact />
      {member.totalSpend !== null
        ? (
            <p className="flex items-baseline justify-between">
              <span className="ld-label text-base-content/70">Total spend</span>
              <span className="ld-display ld-tabular text-3xl">{formatFee(member.totalSpend)}</span>
            </p>
          )
        : null}
    </div>
  )
}
