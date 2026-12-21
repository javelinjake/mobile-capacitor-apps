import type { RoomSummary } from '@ld/roomsnug-core'
import type { ReactNode } from 'react'
import type { RoomProblem } from '@/stores/room.store'
import { BottomSheet } from '@ld/mobile-ui'
import { getTheme } from '@ld/roomsnug-content/themes'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, ChoiceRow, IconCounter } from '@ld/ui'
import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import { InfoSections } from '@/components/boxlid/InfoSections'
import { Heading, Screen, ScreenActions } from '@/components/boxlid/Screen'
import { appConfig } from '@/config/app.config'
import { ROOM_RULES } from '@/config/info-copy'
import { joinRoom, refreshSummary } from '@/lib/room/client'
import { loadName } from '@/lib/room/seat'

const { nameMaxLength, maxPlayers } = DEFAULT_CONFIG.room

/** Choices laid out in two rows that scroll sideways together, so twelve fit on a phone without shrinking. */
function ScrollRows({ label, children }: { label: string, children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="-mx-5 overflow-x-auto px-5 pb-2 pt-1 [scrollbar-width:none]">
      <div className="grid w-max snap-x snap-mandatory grid-flow-col grid-rows-2 gap-2">{children}</div>
    </div>
  )
}

/** Name, counter and the 18+ box. Join is off until all three are right. */
export function JoinScreen({ summary, problem, joining }: { summary: RoomSummary, problem: RoomProblem | null, joining: boolean }) {
  const nameId = useId()
  const formId = useId()
  const [name, setName] = useState('')
  const [counter, setCounter] = useState<number | null>(null)
  const [color, setColor] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const theme = getTheme(summary.themeId)
  const taken = new Set(summary.takenCounters)
  const mine = counter !== null && !taken.has(counter) ? counter : null
  const first = summary.players === 0
  const trimmed = name.trim()
  const ready = trimmed.length >= 1 && trimmed.length <= nameMaxLength && mine !== null && agreed

  useEffect(() => {
    void loadName().then(saved => saved && setName(current => current || saved))
  }, [])

  // Counters go as other people sit down. Keep the grid honest while this screen is open.
  useEffect(() => {
    const timer = setInterval(() => void refreshSummary(), appConfig.summaryEveryMs)
    return () => clearInterval(timer)
  }, [])

  if (summary.full) {
    return (
      <Screen chip={`Room ${summary.code}`}>
        <BoxPanel shadow className="flex flex-col gap-2 p-4" role="alert">
          <Heading label="Sorry" size="lg">This room is full</Heading>
          <p className="text-[15px]">{`A room holds ${maxPlayers} players. Ask the host to start another, or start your own.`}</p>
        </BoxPanel>
        <Link to="/" className="rs-link self-start">Back to the start</Link>
      </Screen>
    )
  }

  return (
    <Screen chip={`Room ${summary.code}`}>
      <BoxPanel className="flex flex-col gap-1 px-3.5 py-3">
        <Heading label={first ? 'Create a room' : 'You\'re joining'} size="lg">{first ? 'Create your room' : `${summary.hostName ?? 'Someone'}'s room`}</Heading>
        <p className="text-sm">
          {first ? 'You\'re the first one in, so you\'ll be the host.' : `${summary.players} ${summary.players === 1 ? 'player' : 'players'} in so far.`}
          {' No account needed.'}
        </p>
      </BoxPanel>

      <form
        id={formId}
        className="flex flex-col gap-3.5"
        onSubmit={(event) => {
          event.preventDefault()
          if (ready)
            joinRoom(trimmed, mine, color)
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={nameId} className="rs-label">Your name</label>
          <input
            id={nameId}
            value={name}
            maxLength={nameMaxLength}
            autoComplete="nickname"
            enterKeyHint="done"
            aria-invalid={problem?.code === 'bad-name' ? true : undefined}
            aria-describedby={problem?.code === 'bad-name' ? `${nameId}-problem` : undefined}
            className="ld-box ld-box-focus h-14 w-full px-3.5 text-lg font-bold outline-none"
            onChange={event => setName(event.target.value)}
          />
          {problem?.code === 'bad-name' ? <p id={`${nameId}-problem`} role="alert" className="text-sm font-bold">{problem.message}</p> : null}
        </div>

        <fieldset className="flex min-w-0 flex-col gap-1.5">
          <legend className="rs-label mb-1.5">Pick your picture</legend>
          <ScrollRows label="Pictures">
            {theme.icons.map((item, index) => {
              const gone = taken.has(index)
              const yours = mine === index
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`${item.name}${gone ? ', taken' : yours ? ', yours' : ''}`}
                  aria-pressed={yours}
                  aria-disabled={gone || undefined}
                  className={`ld-box ld-box-press ld-box-focus flex min-h-14 w-[68px] shrink-0 snap-start flex-col items-center justify-center gap-0.5 ${gone ? 'ld-box-dashed' : ''} ${yours ? 'shadow-[4px_4px_0_var(--color-base-content)]' : ''}`}
                  onClick={() => !gone && setCounter(index)}
                >
                  <IconCounter icon={item.id} color={theme.swatches[color].color} size={34} dashed={gone} />
                  {gone || yours ? <span className="text-[11px] font-bold">{gone ? 'Taken' : 'Yours'}</span> : null}
                </button>
              )
            })}
          </ScrollRows>
          {problem?.code === 'counter-taken' ? <p role="alert" className="text-sm font-bold">{`${problem.message} Pick another.`}</p> : null}
        </fieldset>

        <fieldset className="flex min-w-0 flex-col gap-1.5">
          <legend className="rs-label mb-1.5">{`Pick your colour: ${theme.swatches[color].name}`}</legend>
          <ScrollRows label="Colours">
            {theme.swatches.map((item, index) => (
              <button
                key={item.name}
                type="button"
                aria-label={item.name}
                aria-pressed={color === index}
                className={`ld-box ld-box-press ld-box-focus flex min-h-12 w-[68px] shrink-0 snap-start items-center justify-center ${color === index ? 'shadow-[4px_4px_0_var(--color-base-content)]' : ''}`}
                onClick={() => setColor(index)}
              >
                <span className="h-8 w-8 rounded-full border-[3px] border-base-content" style={{ backgroundColor: item.color }} />
              </button>
            ))}
          </ScrollRows>
          <p className="text-[13px]">Colours can be shared. Pictures cannot, so you are always the only one with yours.</p>
        </fieldset>

        <ChoiceRow type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)}>
          <span className="text-sm font-semibold">I'm 18 or over and I'll follow the room rules.</span>
        </ChoiceRow>
        <button type="button" className="rs-link -mt-2 self-start" onClick={() => setRulesOpen(true)}>Read the room rules</button>

        {problem && problem.code !== 'bad-name' && problem.code !== 'counter-taken'
          ? <BoxPanel dashed role="alert" className="bg-base-100 px-2.5 py-2 text-sm font-bold">{problem.message}</BoxPanel>
          : null}

      </form>

      {/* In the footer, so it is in reach however long the form is. Still the form's own button. */}
      <ScreenActions>
        <BoxButton type="submit" form={formId} tone="accent" size="lg" disabled={!ready} busy={joining} busyLabel="Joining">
          {first ? 'Create the room' : 'Join the room'}
        </BoxButton>
      </ScreenActions>

      <BottomSheet open={rulesOpen} title="Room rules" onClose={() => setRulesOpen(false)}>
        <div className="flex flex-col gap-3 pb-2">
          <InfoSections sections={ROOM_RULES} />
        </div>
      </BottomSheet>
    </Screen>
  )
}
