import type { ReactNode } from 'react'
import { hasRun, LANDLORDS, MATS, PLAIN_BOARD } from '@ld/treble-top-core'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BoardFace } from '@/components/art/BoardFace'
import { DartShape } from '@/components/art/Dart'
import { GoIcon } from '@/components/icons'
import { Logo } from '@/components/Logo'
import { Screen } from '@/components/Screen'
import { CABINET, FIRST, RUN, SETTINGS, TONIGHT } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { startRun } from '@/lib/save/play'
import { useTonight } from '@/lib/use-tonight'

/** Everything a player comes back for. */
export function HomeScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const { date, left } = useTonight()
  const [isAsking, setAsking] = useState(false)
  const canCarryOn = hasRun(save)
  const night = save.nights[date]?.game
  const tonightLine = night
    ? night.stage === 'won' || night.stage === 'lost' ? `Played. ${left} to beat you.` : `You’re half way through it. ${left}.`
    : `Same pubs for everyone. ${left}.`

  function newRun() {
    setAsking(false)
    if (!save.warmedUp) {
      void navigate(FIRST)
      return
    }
    startRun()
    void navigate(RUN)
  }

  return (
    <Screen>
      <main className="relative flex min-h-0 flex-1 flex-col">
        <div className="shrink-0" style={{ paddingTop: 'calc(var(--safe-top) + 1.75rem)' }}><Logo /></div>
        <HomeBoard />
        <div className="h-2.5 shrink-0 bg-panel" aria-hidden="true" />
        <nav aria-label="Play" className="flex shrink-0 flex-col gap-2.5 px-5 pb-6 pt-3.5 short:gap-2 short:pb-3">
          <button type="button" className="btn btn-primary btn-main mb-1.5 w-full" onClick={canCarryOn ? () => void navigate(RUN) : newRun}>{canCarryOn ? 'Carry on your run' : 'New run'}</button>
          <HomeLink title="Tonight’s run" line={tonightLine} onPress={() => void navigate(TONIGHT)} />
          <HomeLink title="Trophy cabinet" line={`${save.cabinet.mats.length} of ${MATS.length} mats, ${save.cabinet.landlords.length} of ${LANDLORDS.length} landlords`} onPress={() => void navigate(CABINET)} />
          <div className="mt-1 flex gap-3">
            {canCarryOn ? <OutlineButton onPress={() => setAsking(true)}>New run</OutlineButton> : null}
            <OutlineButton onPress={() => void navigate(SETTINGS)}>Settings</OutlineButton>
          </div>
        </nav>
      </main>
      <ConfirmDialog
        open={isAsking}
        title="Start a new run?"
        body="The one you’re on ends here. What you’ve found stays in the cabinet."
        confirmLabel="Start a new run"
        onCancel={() => setAsking(false)}
        onConfirm={newRun}
      />
    </Screen>
  )
}

/** The top of the board, sitting on a shelf with two darts in the treble 20. On a tall screen it slides down, so the shelf always cuts it off. */
function HomeBoard() {
  return (
    <div className="relative mt-3 min-h-0 flex-1 overflow-hidden short:mt-1" aria-hidden="true">
      <svg viewBox="17 17 356 365" className="absolute left-1/2 top-[max(1.25rem,calc(100%-16.5rem))] w-80 -translate-x-1/2 short:top-2.5" fill="none">
        <circle cx="195" cy="204" r="178" className="fill-panel" />
        <BoardFace board={PLAIN_BOARD} isMarked={false} />
        <g transform="translate(191.4 102.9) rotate(-22)"><DartShape darts="brass" /></g>
        <g transform="translate(199.5 102) rotate(16)"><DartShape darts="brass" /></g>
      </svg>
    </div>
  )
}

function HomeLink({ title, line, onPress }: { title: string, line: string, onPress: () => void }) {
  return (
    <button type="button" className="flex min-h-[4.375rem] w-full items-center gap-2 rounded-field bg-panel px-4 py-2 text-left short:min-h-14" onClick={onPress}>
      <span className="min-w-0 flex-1">
        <span className="block text-[1.1875rem] font-bold leading-tight">{title}</span>
        <span className="block font-normal leading-snug text-soft">{line}</span>
      </span>
      <GoIcon />
    </button>
  )
}

function OutlineButton({ onPress, children }: { onPress: () => void, children: ReactNode }) {
  return <button type="button" className="btn btn-ghost min-h-14 flex-1 rounded-2xl border-3 border-white short:min-h-12" onClick={onPress}>{children}</button>
}
