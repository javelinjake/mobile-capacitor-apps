import { ListGroup, ListItem, ScreenContent } from '@ld/mobile-ui'
import { ErrorState, LoadingState } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { NameForm } from '../../../components/game/NameForm'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { gameKeys, useProfile } from '../../../hooks/use-game'
import { gameApi } from '../../../lib/game/game-api'
import { formatError } from '../../../utils/format-error'
import { InvitePanel } from './InvitePanel'
import { PushPrompt } from './PushPrompt'

/**
 * Start a league: a display name if there is none yet, the league's name, then the invite link to share. It waits for
 * the player's profile (cached after the first visit) to know whether a name is needed, and says when that fails.
 */
export function NewLeagueScreen() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const { data: profile, error: profileError, isPending: profilePending, refetch: refetchProfile } = useProfile()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState<{ id: string, name: string, code: string } | null>(null)
  const [askPush, setAskPush] = useState(false)

  return (
    <>
      <WindowHeader title="New league" onBack={() => navigate(-1)} />
      <ScreenContent>
        <div className="flex flex-col gap-6">
          {profilePending ? <LoadingState message="Getting your name…" /> : null}
          {!profile && profileError
            ? (
                <section className="flex flex-col gap-3">
                  <ErrorState title="Could not load your name" body={formatError(profileError)} />
                  <button type="button" className="btn btn-primary ld-display min-h-14 text-2xl" onClick={() => void refetchProfile()}>Try again</button>
                </section>
              )
            : null}
          {profile && !profile.name
            ? (
                <section className="flex flex-col gap-3">
                  <p className="text-xl">First, the name your mates will see.</p>
                  <NameForm submitLabel="That's me" />
                </section>
              )
            : null}
          {profile?.name && !created
            ? (
                <form
                  className="flex flex-col gap-3"
                  onSubmit={(event) => {
                    event.preventDefault()
                    setPending(true)
                    setError(null)
                    gameApi.createLeague(name)
                      .then((answer) => {
                        client.setQueryData(gameKeys.leagues(), { now: answer.now, leagues: answer.leagues })
                        void client.invalidateQueries({ queryKey: gameKeys.today() })
                        const league = answer.leagues.find(l => l.id === answer.leagueId)!
                        setCreated({ id: league.id, name: league.name, code: league.inviteCode })
                        setAskPush(true)
                      })
                      .catch(reason => setError(formatError(reason)))
                      .finally(() => setPending(false))
                  }}
                >
                  <label htmlFor="league-name" className="ld-label text-sm text-base-content/70">League name</label>
                  <input id="league-name" className="input ld-display h-14 w-full border-0 border-b-4 border-primary bg-neutral text-2xl text-neutral-content" maxLength={30} value={name} onChange={event => setName(event.target.value)} placeholder="The Lads" />
                  {error ? <ErrorState title="Could not start the league" body={error} /> : null}
                  <button type="submit" className="btn btn-primary ld-display min-h-14 text-2xl" disabled={pending || name.trim().length < 2}>{pending ? 'Starting…' : 'Start the league'}</button>
                </form>
              )
            : null}
          {created
            ? (
                <>
                  <InvitePanel code={created.code} leagueName={created.name} />
                  <ListGroup label="In so far">
                    <ListItem title={<span className="ld-display text-2xl">{profile?.name}</span>} subtitle="You, admin" />
                  </ListGroup>
                  <Link to={`/leagues/${created.id}`} className="btn btn-outline ld-display min-h-12 text-xl">Done</Link>
                </>
              )
            : null}
        </div>
      </ScreenContent>
      <PushPrompt open={askPush} onClose={() => setAskPush(false)} />
    </>
  )
}
