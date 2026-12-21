import { DEFAULT_CONFIG, isRoomCode, normaliseCode } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag } from '@ld/ui'
import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Logo } from '@/components/boxlid/Logo'
import { Screen } from '@/components/boxlid/Screen'
import { createRoom, findRoom } from '@/lib/room/client'
import { themeFor } from '@/lib/theme/apply-theme'

const PROBLEMS = {
  'no-room': 'No room with that code. Check the letters with the host.',
  'full': 'That room is full.',
  'slow-down': 'Too many tries. Wait a minute.',
  'offline': 'Could not reach the server. Check your connection and try again.',
}

export function HomeScreen() {
  const navigate = useNavigate()
  const inputId = useId()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState<'join' | 'start' | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  // Before any room: the theme for today, by this phone's date. There is no server to ask yet, and a phone a day
  // out only shows the season's look a day early or late.
  const theme = themeFor()
  const ready = isRoomCode(code, DEFAULT_CONFIG)

  const join = async () => {
    setBusy('join')
    setProblem(null)
    const found = await findRoom(code)
    setBusy(null)
    if (!found.ok)
      setProblem(PROBLEMS[found.reason])
    else if (found.summary.full)
      setProblem(PROBLEMS.full)
    else
      void navigate(`/r/${code}`)
  }

  const start = async () => {
    setBusy('start')
    setProblem(null)
    try {
      void navigate(`/r/${await createRoom()}`)
    }
    catch {
      setProblem(PROBLEMS.offline)
      setBusy(null)
    }
  }

  return (
    <Screen header={null}>
      <div className="flex flex-col items-start gap-3 pt-4">
        <Logo size="lg" emblem={theme.emblem} as="h1" className="-mx-[0.5em]" />
        <p className="text-[17px] font-semibold">Party games for the whole room, on your phones.</p>
      </div>

      <BoxPanel as="form" shadow className="flex flex-col gap-2.5 p-4" onSubmit={(event: React.FormEvent) => event.preventDefault()}>
        <label htmlFor={inputId} className="rs-label">Room code</label>
        <input
          id={inputId}
          value={code}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={`${inputId}-help`}
          aria-invalid={problem ? true : undefined}
          className="ld-box ld-display ld-box-focus h-16 w-full px-3.5 text-center text-[32px] tracking-[10px] uppercase outline-none"
          onChange={(event) => {
            setCode(normaliseCode(event.target.value, DEFAULT_CONFIG))
            setProblem(null)
          }}
        />
        <p id={`${inputId}-help`} className="text-[13px]">Ask the host for the 5 letters, or tap the link they sent you.</p>
        {problem ? <p role="alert" className="text-sm font-bold">{problem}</p> : null}
        <BoxButton type="submit" tone="accent" size="lg" shadow={false} disabled={!ready} busy={busy === 'join'} busyLabel="Looking" onClick={() => void join()}>
          Join room
        </BoxButton>
      </BoxPanel>

      <div className="flex items-center gap-3 text-[13px] font-bold" aria-hidden="true">
        <span className="h-[3px] flex-1 bg-neutral" />
        <span>OR</span>
        <span className="h-[3px] flex-1 bg-neutral" />
      </div>

      <BoxButton tone="ink" size="lg" busy={busy === 'start'} busyLabel="Starting" onClick={() => void start()}>
        Start a new room
      </BoxButton>

      <nav aria-label="About" className="mt-auto flex flex-wrap items-center gap-x-[18px]">
        <Link to="/how" className="rs-link">How it works</Link>
        <Link to="/rules" className="rs-link">Room rules</Link>
        <Link to="/privacy" className="rs-link">Privacy</Link>
        <Link to="/settings" className="rs-link">Settings</Link>
        <Tag className="ml-auto px-2 py-1 text-xs">18+</Tag>
      </nav>
    </Screen>
  )
}
