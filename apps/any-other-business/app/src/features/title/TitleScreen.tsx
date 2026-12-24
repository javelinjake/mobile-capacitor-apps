import type { ReactNode } from 'react'
import type { TitleAction, TitleChoice } from './title-choices'
import { ENDING_IDS, REGULAR_IDS } from '@ld/any-other-business-core'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { EndingsIcon, RegularsIcon, SettingsIcon } from '@/components/icons'
import { Screen } from '@/components/Screen'
import { BALLOT, ENDINGS_PAGE, MEETING, REGULARS_PAGE, SETTINGS } from '@/lib/places'
import { startTerm } from '@/lib/play'
import { useSave } from '@/lib/save/game'
import { CouncilBench } from './CouncilBench'
import { CountingQuestion } from './CountingQuestion'
import { titleChoices } from './title-choices'

/** The agenda item everybody dreads, as pinned to the village hall door. */
function Sign() {
  return (
    <h1 className="relative mx-auto mt-3 w-fit shrink-0 -rotate-2 whitespace-nowrap border-2 border-ink bg-paper px-[1.4rem] pb-3 pt-[1.15rem] font-display text-[clamp(2.1rem,11.8vw,2.9rem)] leading-[1.08] text-ink short:mt-1 short:pb-1.5 short:pt-2.5">
      <span className="sr-only">Any Other Business</span>
      <span aria-hidden="true">
        <span className="block">7. Any other</span>
        <span className="block pl-[1.2em]">business</span>
        <span className="absolute -bottom-5 -right-5 -rotate-[9deg] border-[3px] border-stamp bg-paper px-2.5 pb-1 pt-2 text-[0.5em] leading-none text-stamp">carried</span>
      </span>
    </h1>
  )
}

function BigButton({ choice, isMain, onPress }: { choice: TitleChoice, isMain: boolean, onPress: () => void }) {
  return (
    <button type="button" className={`btn h-auto flex-col flex-nowrap gap-0 ${isMain ? 'btn-primary min-h-16' : 'btn-secondary min-h-[3.75rem] short:min-h-12'}`} onClick={onPress}>
      <span className={isMain ? 'text-[1.375rem] font-extrabold leading-tight' : 'text-lg'}>{choice.words}</span>
      {choice.small ? <span className="text-base font-semibold leading-tight">{choice.small}</span> : null}
    </button>
  )
}

function Tile({ to, icon, name, score }: { to: string, icon: ReactNode, name: string, score?: string }) {
  return (
    <Link to={to} className="btn h-[4.5rem] flex-col flex-nowrap justify-center gap-0.5 rounded-2xl bg-shade px-1 text-white">
      {icon}
      <span className="text-base font-bold leading-tight">{name}</span>
      {score ? <span className="whitespace-nowrap text-sm font-medium leading-tight">{score}</span> : null}
    </Link>
  )
}

/** The first screen: straight back into the meeting, or a new one. */
export function TitleScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const [isAsking, setAsking] = useState(false)
  const choices = titleChoices(save)
  const isSitting = choices[0]!.action === 'carry-on'

  function startNewTerm() {
    setAsking(false)
    startTerm()
    void navigate(MEETING)
  }

  const actions: Record<TitleAction, () => void> = {
    'carry-on': () => void navigate(MEETING),
    'see-ending': () => void navigate(MEETING),
    'ballot': () => void navigate(BALLOT),
    'new-term': isSitting ? () => setAsking(true) : startNewTerm,
  }

  return (
    <Screen>
      <main className="flex min-h-0 flex-1 flex-col pb-4" style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}>
        <Sign />
        <div className="relative -mb-5 mt-[clamp(0.5rem,35dvh-15.5rem,3.5rem)] min-h-0 flex-1 overflow-hidden"><CouncilBench className="absolute inset-0 h-full w-full" /></div>
        <div className="relative flex shrink-0 flex-col gap-3 px-[1.125rem]">
          {choices.map((choice, index) => <BigButton key={choice.action} choice={choice} isMain={index === 0} onPress={actions[choice.action]} />)}
          <nav className="mt-1 grid grid-cols-3 gap-2.5">
            <Tile to={ENDINGS_PAGE} icon={<EndingsIcon />} name="Endings" score={`${save.endings.length} of ${ENDING_IDS.length}`} />
            <Tile to={REGULARS_PAGE} icon={<RegularsIcon />} name="Regulars" score={`${save.regularsMet.length} of ${REGULAR_IDS.length}`} />
            <Tile to={SETTINGS} icon={<SettingsIcon />} name="Settings" />
          </nav>
        </div>
      </main>
      <CountingQuestion />
      <ConfirmDialog
        open={isAsking}
        title="Walk out of this term?"
        body="It won’t count as an ending, and nothing from it carries over. The council will notice, eventually."
        confirmLabel="Start a new term"
        onCancel={() => setAsking(false)}
        onConfirm={startNewTerm}
      />
    </Screen>
  )
}
