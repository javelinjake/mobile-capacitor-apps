import type { LeaguePreview } from '@ld/undisclosed-fee-core'
import { ScreenContent } from '@ld/mobile-ui'
import { Banner, BannerStack, ErrorState, LoadingState } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { NameForm } from '../../../components/game/NameForm'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { gameKeys, useProfile, useToday } from '../../../hooks/use-game'
import { gameApi } from '../../../lib/game/game-api'
import { formatError } from '../../../utils/format-error'
import { PushPrompt } from './PushPrompt'

/** "I have an invite link": paste one, or arrive from one. A new mate plays today's five before seeing anyone's. */
export function JoinScreen() {
  const { code: fromLink } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { data: profile, error: profileError, refetch: refetchProfile } = useProfile()
  const { data: today } = useToday()
  const [typed, setTyped] = useState('')
  const [code, setCode] = useState(fromLink ?? null)
  const [preview, setPreview] = useState<LeaguePreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)
  const [joined, setJoined] = useState<string | null>(null)
  const [askPush, setAskPush] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!code)
      return
    // What a previous code showed is cleared where the code changes (`another`, Try again), not here.
    let current = true
    gameApi.previewLeague(code)
      .then((found) => {
        if (current)
          setPreview(found)
      })
      .catch((reason) => {
        if (current)
          setError(formatError(reason))
      })
    return () => {
      current = false
    }
  }, [code, attempt])

  const join = () => {
    if (!code || joining)
      return
    setJoining(true)
    setJoinError(null)
    gameApi.joinLeague(code)
      .then((answer) => {
        client.setQueryData(gameKeys.leagues(), { now: answer.now, leagues: answer.leagues })
        void client.invalidateQueries({ queryKey: gameKeys.today() })
        setJoined(answer.leagueId)
        setAskPush(true)
      })
      .catch(reason => setJoinError(formatError(reason)))
      .finally(() => setJoining(false))
  }

  /** Back to the box, for a different link. */
  const another = () => {
    setCode(null)
    setPreview(null)
    setError(null)
    setTyped('')
    if (fromLink)
      navigate('/join', { replace: true })
  }

  const played = today?.status === 'finished'
  return (
    <>
      <WindowHeader title="Join a league" />
      <ScreenContent>
        <div className="-mx-4 flex flex-col gap-6">
          {!code
            ? (
                <form
                  className="flex flex-col gap-3 px-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    setCode(typed.trim().split('/').pop() ?? '')
                  }}
                >
                  <label htmlFor="invite" className="ld-label text-sm text-base-content/70">Invite link or code</label>
                  <input id="invite" className="input h-14 w-full border-0 bg-neutral text-xl text-neutral-content" value={typed} onChange={event => setTyped(event.target.value)} placeholder="the-lads-K7MQ" autoCapitalize="none" />
                  <button type="submit" className="btn btn-primary ld-display min-h-14 text-2xl" disabled={!typed.trim()}>Find the league</button>
                </form>
              )
            : null}
          {code && !preview && !error ? <LoadingState message="Finding the league…" /> : null}
          {error
            ? (
                <div className="flex flex-col gap-3 px-4">
                  <ErrorState title="That link did not work" body={error} />
                  <button
                    type="button"
                    className="btn btn-primary ld-display min-h-14 text-2xl"
                    onClick={() => {
                      setError(null)
                      setAttempt(value => value + 1)
                    }}
                  >
                    Try again
                  </button>
                  <button type="button" className="btn btn-ghost ld-label min-h-11" onClick={another}>Use a different link</button>
                </div>
              )
            : null}
          {preview && !joined
            ? (
                <section className="flex flex-col gap-4">
                  <BannerStack>
                    <Banner tone="error" size="sm" live>You're invited</Banner>
                    <Banner tone="neutral" size="xl" delay={100}>{preview.name}</Banner>
                    <Banner size="sm" delay={200}>{`${preview.members} ${preview.members === 1 ? 'member' : 'members'}`}</Banner>
                  </BannerStack>
                  <div className="flex flex-col gap-3 px-4">
                    {preview.full ? <p className="text-lg">This league is full.</p> : null}
                    {/* Whether a name is needed first comes from the profile: wait for it, and say if it fails. */}
                    {!preview.full && !profile && !profileError ? <LoadingState message="Getting your name…" /> : null}
                    {!preview.full && !profile && profileError
                      ? (
                          <>
                            <ErrorState title="Could not load your name" body={formatError(profileError)} />
                            <button type="button" className="btn btn-primary ld-display min-h-14 text-2xl" onClick={() => void refetchProfile()}>Try again</button>
                          </>
                        )
                      : null}
                    {!preview.full && profile && !profile.name
                      ? (
                          <>
                            <p className="text-lg">Pick the name your mates will see.</p>
                            <NameForm submitLabel="That's me" />
                          </>
                        )
                      : null}
                    {!preview.full && profile?.name
                      ? (
                          <>
                            {joinError ? <ErrorState title="Could not join the league" body={joinError} /> : null}
                            <button type="button" className="btn btn-primary ld-display min-h-14 text-2xl" disabled={joining} onClick={join}>
                              {joining ? 'Joining…' : preview.alreadyIn ? 'Open the league' : 'Join the league'}
                            </button>
                          </>
                        )
                      : null}
                  </div>
                </section>
              )
            : null}
          {joined
            ? (
                <section className="flex flex-col gap-3 px-4">
                  <p className="text-xl">{played ? 'You are in. Here is what everyone signed.' : 'You are in. Play today\'s five first: nobody sees answers before they have played.'}</p>
                  <button type="button" className="btn btn-primary ld-display min-h-14 text-2xl" onClick={() => navigate(played ? `/leagues/${joined}/reveal` : '/play')}>{played ? 'See the reveal' : 'Play today\'s five'}</button>
                </section>
              )
            : null}
        </div>
      </ScreenContent>
      <PushPrompt open={askPush} onClose={() => setAskPush(false)} />
    </>
  )
}
