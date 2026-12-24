import type { FieldPlan, Save } from '@ld/thatll-do-core'
import { arrivesWith, dogOf, findField, isOpen, nextField, openUp } from '@ld/thatll-do-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { MiniFlock } from '@/components/field/MiniFlock'
import { StillField } from '@/components/field/StillField'
import { SettingsIcon } from '@/components/icons'
import { Logo } from '@/components/Logo'
import { RoundButton, Screen } from '@/components/Screen'
import { fieldPlace, FIELDS, KENNEL, SETTINGS, TRIAL } from '@/lib/places'
import { useSave } from '@/lib/save/game'

/** The big button: the field they are up to, or the list of them when that one is shut or there are none left. */
function wayOn(save: Save): { words: string, to: string, plan: FieldPlan } {
  const next = nextField(save)
  if (!next)
    return { words: 'Play a field again', to: FIELDS, plan: findField(30)! }
  if (!isOpen(save, next.id))
    return { words: 'The Fell wants 200 sheep', to: FIELDS, plan: next }
  return { words: `Field ${next.id}: ${next.name}`, to: fieldPlace(next.id), plan: next }
}

function Tile({ words, onPress }: { words: string, onPress: () => void }) {
  return <button type="button" className="btn btn-secondary h-24 min-w-0 flex-1 rounded-3xl px-2 text-lg leading-tight short:h-16" onClick={onPress}>{words}</button>
}

export function HomeScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const { words, to, plan } = wayOn(save)
  const count = Math.max(1, arrivesWith(save, plan.id))
  // The field they are about to walk into, with everyone who is coming already in it.
  const { field, flock } = useMemo(() => openUp(plan, count, `field ${plan.id}`), [plan, count])

  return (
    <Screen isWide insetBottom={false}>
      <main className="relative flex min-h-0 flex-1 flex-col">
        <StillField field={field} flock={flock} dog={dogOf(save)} middle="inset-x-0 bottom-0 top-[calc(var(--safe-top)+3.625rem)] short:top-[calc(var(--safe-top)+1.5rem)]" />
        <h1 className="relative z-[1] text-center text-[4.5625rem] short:text-[3.25rem]" style={{ paddingTop: 'calc(var(--safe-top) + 2.125rem)' }}><Logo /></h1>
        <div className="absolute right-3 z-10" style={{ top: 'calc(var(--safe-top) + 0.75rem)' }}>
          <RoundButton label="Settings" onPress={() => void navigate(SETTINGS)}><SettingsIcon /></RoundButton>
        </div>
        <div className="flex-1" />
        <section aria-label="Your flock" className="relative z-10 rounded-t-[1.875rem] bg-base-100" style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.5rem)' }}>
          <div className="mx-auto flex max-w-[34rem] flex-col gap-3 px-[1.125rem] pt-5 short:gap-2 short:pt-3">
            <div className="flex items-center justify-between gap-3 pb-2.5 short:pb-1">
              <p className="min-w-0 leading-none">
                <span className="block text-[3.5rem] font-extrabold leading-[0.95]">{formatNumber(save.flock)}</span>
                <span className="block text-[1.1875rem] font-semibold">sheep in your flock</span>
              </p>
              <MiniFlock className="h-[5.25rem] w-[9.375rem] shrink-0 short:h-16" />
            </div>
            <button type="button" className="btn btn-primary btn-main w-full px-3" onClick={() => void navigate(to)}>{words}</button>
            <nav aria-label="Everything else" className="flex gap-2.5">
              <Tile words="Weekly trial" onPress={() => void navigate(TRIAL)} />
              <Tile words="Fields" onPress={() => void navigate(FIELDS)} />
              <Tile words="Kennel" onPress={() => void navigate(KENNEL)} />
            </nav>
          </div>
        </section>
      </main>
    </Screen>
  )
}
