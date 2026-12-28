import type { TrackTable } from '@ld/one-lap-core'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { NameField } from '@/components/NameField'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { Waiting } from '@/components/Waiting'
import { problemWords, refusalOf } from '@/lib/race/refusal'
import { useCrewChanges, useInvite } from '@/lib/race/use-crews'
import { peopleWords } from '@/lib/words'

/** What the link to a group opens. It says which one before it asks for anything. */
export function JoinScreen({ code, table, onBack }: { code: string, table: TrackTable, onBack: () => void }) {
  const navigate = useNavigate()
  const { data: crew, error, refetch } = useInvite(code)
  const { join } = useCrewChanges()
  const [myName, setMyName] = useState('')
  const needsName = table.me.name === null

  if (!crew) {
    return (
      <Waiting title="Groups" onBack={onBack} problem={error} onRetry={() => void refetch()}>
        {refusalOf(error) === 'invite-missing' ? <Link to="/" replace className="btn btn-primary btn-go">Drive today’s track</Link> : null}
      </Waiting>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (join.isPending || (needsName && !myName.trim()))
      return
    join.mutate({ code, ...(needsName ? { myName: myName.trim() } : {}) }, { onSuccess: () => void navigate('/', { replace: true }) })
  }

  const words = crew.isIn ? 'You’re already in this one.' : crew.isFull ? 'It’s full. Twenty is as many as a group can hold.' : `${peopleWords(crew.members)} already. Everybody gets the same new track each day, and the quickest lap wins.`
  const canJoin = !crew.isIn && !crew.isFull
  return (
    <Screen onBack={onBack}>
      <TitleBar title="Join a group" onBack={onBack} />
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
        <ScreenBody className="justify-center gap-6">
          <div>
            <h2 className="font-race text-5xl font-extrabold leading-none text-you">{crew.name}</h2>
            <p className="mt-2 text-xl leading-snug">{words}</p>
          </div>
          {canJoin && needsName ? <NameField value={myName} onChange={setMyName} /> : null}
          {join.error ? <p role="alert" className="font-semibold">{problemWords(join.error)}</p> : null}
        </ScreenBody>
        <ScreenActions>
          {canJoin
            ? <button type="submit" className="btn btn-primary btn-go" disabled={join.isPending || (needsName && !myName.trim())}>{join.isPending ? 'Joining' : 'Join'}</button>
            : <Link to="/" replace className="btn btn-primary btn-go">Drive today’s track</Link>}
        </ScreenActions>
      </form>
    </Screen>
  )
}
