import { ScreenContent } from '@ld/mobile-ui'
import { crewUnlockName } from '@ld/pixel-pitch-core'
import { EmptyState, ErrorState, LoadingState, useToast } from '@ld/ui'
import { Link, useNavigate, useParams } from 'react-router'
import { crewApi } from '@/features/game/api/crew-api'
import { CrewCardRow } from '@/features/game/components/crew/CrewCardRow'
import { refusalCode } from '@/features/game/lib/refused'
import { useCrewAction, useCrewPreview, useCrewStatus } from '@/features/game/queries/use-crew'
import { useGameConfig } from '@/features/game/queries/use-game'
import { formatError } from '@/utils/format-error'

/** An invite link: the crew it opens, and a button to join it (or what has to happen first). */
export function JoinCrewPage() {
  const { code = '' } = useParams()
  const toast = useToast()
  const navigate = useNavigate()
  const config = useGameConfig()
  const preview = useCrewPreview(code)
  const status = useCrewStatus()
  const join = useCrewAction(crewApi.join)
  const welcome = (name: string) => {
    toast.push(`Welcome to ${name}!`, 'success')
    void navigate('/league?view=crew', { replace: true })
  }

  let body
  if (preview.isPending || status.isPending) {
    body = <LoadingState message="Opening the invite…" />
  }
  else if (preview.isError && refusalCode(preview.error) === 'crew-code') {
    body = <EmptyState title="That invite has run out" body="Ask for a new invite code. A crew can change its code at any time." />
  }
  else if (preview.isError) {
    // Offline, or the server failed: the invite may be fine, so it can be tried again.
    body = (
      <div className="flex flex-col gap-3">
        <ErrorState title="Could not open the invite" body="Check your connection and try again." />
        <button type="button" className="btn btn-primary min-h-11" disabled={preview.isFetching} onClick={() => void preview.refetch()}>
          {preview.isFetching ? 'Trying…' : 'Try again'}
        </button>
      </div>
    )
  }
  else {
    const crew = preview.data.crew
    const mine = status.data?.crew
    const blocked = status.data?.locked === 'league'
      ? `Crews open at ${crewUnlockName(config)}. Keep climbing and come back.`
      : status.data?.locked === 'guest'
        ? 'Crews need an account. Make one in Settings, then open this invite again.'
        : mine
          ? (mine.crew.id === crew.id ? 'You are in this crew already.' : `You are in ${mine.crew.name}. Leave it first to join this one.`)
          : status.data?.joinFrom
            ? 'You changed crew this week. You can join this one from Monday.'
            : null
    body = (
      <div className="flex flex-col gap-3">
        <h2>You're invited</h2>
        <CrewCardRow crew={crew} />
        {blocked
          ? <span className="text-muted">{blocked}</span>
          : (
              <button type="button" className="btn btn-primary min-h-12 font-display text-xs" disabled={join.isPending} onClick={() => join.mutate({ code }, { onError: error => toast.push(formatError(error), 'error'), onSuccess: () => welcome(crew.name) })}>
                {`Join ${crew.name}`}
              </button>
            )}
        <Link to="/league?view=crew" className="btn btn-ghost min-h-11">Go to crews</Link>
      </div>
    )
  }
  return <ScreenContent>{body}</ScreenContent>
}
