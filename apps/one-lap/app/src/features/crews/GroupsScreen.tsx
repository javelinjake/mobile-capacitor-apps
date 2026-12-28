import type { Crew, TrackTable } from '@ld/one-lap-core'
import type { FormEvent } from 'react'
import { CREW_NAME_LENGTH, placeWords } from '@ld/one-lap-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ForwardIcon } from '@/components/icons'
import { BigField, NameField } from '@/components/NameField'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { problemWords } from '@/lib/race/refusal'
import { standingsOf } from '@/lib/race/standings'
import { useCrewChanges } from '@/lib/race/use-crews'
import { useSettings } from '@/lib/settings'
import { useInviteSender } from '@/lib/share/use-send'
import { peopleWords } from '@/lib/words'
import { CrewSheet } from './CrewSheet'

const HEADING = 'font-race text-3xl font-extrabold text-you'

/** Start a group, join one, and the ones you are in. */
export function GroupsScreen({ table, onBack }: { table: TrackTable, onBack: () => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const { crews, me } = table
  const [myName, setMyName] = useState('')
  const needsName = me.name === null
  const giving = needsName ? myName.trim() : undefined
  const canGo = !needsName || myName.trim().length > 0

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Groups" onBack={onBack} />
      <ScreenBody className="gap-7">
        {needsName ? <NameField value={myName} onChange={setMyName} /> : null}
        <StartOne myName={giving} canGo={canGo} />
        <hr className="-mx-4.5 border-t-3 border-line" />
        <JoinOne myName={giving} canGo={canGo} />
        {crews.length > 0 ? <Yours table={table} onOpen={setOpen} /> : null}
      </ScreenBody>
      <CrewSheet crew={crews.find(crew => crew.id === open) ?? null} onClose={() => setOpen(null)} />
    </Screen>
  )
}

interface Going { myName: string | undefined, canGo: boolean }

const NEEDS_NAME = 'Say what your mates call you first.'

function StartOne({ myName, canGo }: Going) {
  const [name, setName] = useState('')
  const { start } = useCrewChanges()
  const send = useInviteSender()
  const isLongEnough = name.trim().length >= CREW_NAME_LENGTH.least

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!canGo || !isLongEnough || start.isPending)
      return
    start.mutate({ name: name.trim(), ...(myName ? { myName } : {}) }, {
      onSuccess: ({ crewId, crews }) => {
        setName('')
        const crew = crews.find(one => one.id === crewId)
        if (crew)
          void send(crew)
      },
    })
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <h2 className={HEADING}>Start one</h2>
      <BigField label="What’s it called?" value={name} onChange={setName} isFilled placeholder="The Paddock" maxLength={CREW_NAME_LENGTH.most} autoCapitalize="words" autoComplete="off" enterKeyHint="go" />
      <button type="submit" className="btn btn-primary btn-go mt-2" disabled={!canGo || !isLongEnough || start.isPending}>{start.isPending ? 'Making it' : 'Send the link'}</button>
      {start.error ? <p role="alert" className="font-semibold">{problemWords(start.error)}</p> : null}
      <p className="leading-snug">{isLongEnough && !canGo ? NEEDS_NAME : 'Up to 20 people. They can drive today’s track in a browser before they get the app.'}</p>
    </form>
  )
}

function JoinOne({ myName, canGo }: Going) {
  const navigate = useNavigate()
  const toast = useToast()
  const [code, setCode] = useState('')
  const { join } = useCrewChanges()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!canGo || !code.trim() || join.isPending)
      return
    join.mutate({ code: code.trim(), ...(myName ? { myName } : {}) }, {
      onSuccess: ({ crewId, crews }) => {
        toast.push(`You’re in ${crews.find(crew => crew.id === crewId)?.name ?? 'the group'}.`, 'success')
        void navigate('/table')
      },
    })
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <h2 className={HEADING}>Join one</h2>
      <BigField label="Got a code?" value={code} onChange={setCode} placeholder="paddock-K7MQ2P" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={40} enterKeyHint="go" />
      {code.trim() ? <button type="submit" className="btn btn-side w-full flex-none" disabled={!canGo || join.isPending}>{join.isPending ? 'Joining' : 'Join'}</button> : null}
      {code.trim() && !canGo ? <p>{NEEDS_NAME}</p> : null}
      {join.error ? <p role="alert" className="font-semibold">{problemWords(join.error)}</p> : null}
    </form>
  )
}

/** `7 people, you’re 2nd`, on today's track. */
function crewLine(table: TrackTable, crew: Crew, pace: 'normal' | 'slower'): string {
  const { rows } = standingsOf(table, crew, pace)
  const mine = rows.find(row => row.isMe)
  return `${peopleWords(crew.members.length)}${mine && rows.length > 1 ? `, you’re ${placeWords(mine.place)}` : ''}`
}

function Yours({ table, onOpen }: { table: TrackTable, onOpen: (id: string) => void }) {
  const { pace } = useSettings()
  return (
    <section>
      <h2 className={HEADING}>Yours</h2>
      <ul className="divide-y-2 divide-line border-b-2 border-line">
        {table.crews.map(crew => (
          <li key={crew.id}>
            <button type="button" className="flex min-h-16 w-full cursor-pointer items-center gap-3 py-2 text-left" onClick={() => onOpen(crew.id)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-bold">{crew.name}</span>
                <span className="block">{crewLine(table, crew, pace)}</span>
              </span>
              <ForwardIcon />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
