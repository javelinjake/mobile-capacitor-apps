import type { ReactNode } from 'react'
import { useGoBack } from '@ld/app-kit/router'
import { bakesMade, stateNow } from '@ld/mother-dough-core'
import { Navigate, useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { BakePicture } from '@/components/art/things'
import { Kitchen } from '@/components/Kitchen'
import { BackButton, COLUMN, Screen } from '@/components/Screen'
import { useTime } from '@/lib/clock'
import { BAKE, HOME, SPLIT } from '@/lib/places'
import { useHim } from '@/lib/save/game'

/** The one choice. Both halves of it are good, so neither button is bigger. */
export function DoubledScreen() {
  const { starter, look, bakes } = useHim()
  const now = useTime()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const baked = bakesMade(bakes)

  if (stateNow(starter, now).mood !== 'doubled')
    return <Navigate to={HOME} replace />

  return (
    <Screen onBack={goBack}>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Kitchen isPink className="min-h-[17rem] flex-1">
          <header className={`shrink-0 px-5 ${COLUMN}`} style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}><BackButton onBack={goBack} /></header>
          <div className="flex min-h-0 flex-1 items-end justify-center pt-2"><Jar look={look} level={2} mood="doubled" name={starter.name} isLively className="h-full max-h-[20rem]" /></div>
        </Kitchen>
        <div className={`flex shrink-0 flex-col px-5 pt-6 short:pt-4 ${COLUMN}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
          <h1 className="text-[2.5rem] short:text-3xl">He’s doubled</h1>
          <p className="mt-2 text-lg leading-snug">Use him now, or he’ll sink back in a bit. No harm done if he does.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 short:mt-3">
            <Choice title="Bake" under={baked === 0 ? 'His very first' : `Bake number ${baked + 1}`} className="bg-base-100" onPress={() => void navigate(BAKE)}>
              <BakePicture id="loaf" className="h-18" />
            </Choice>
            <Choice title="Split" under="Give half away" className="bg-jam text-white" onPress={() => void navigate(SPLIT)}>
              <Jar look={look} level={0.8} mood="rising" className="h-18 w-14" />
              <Jar look="blue" level={0.8} mood="rising" className="h-18 w-14" />
            </Choice>
          </div>
        </div>
      </main>
    </Screen>
  )
}

function Choice({ title, under, className, onPress, children }: { title: string, under: string, className: string, onPress: () => void, children: ReactNode }) {
  return (
    <button type="button" className={`flex h-44 flex-col items-center justify-center gap-1 rounded-[1.375rem] short:h-36 ${className}`} onClick={onPress}>
      <span className="mb-1.5 flex h-18 items-center justify-center gap-2">{children}</span>
      <span className="big-words text-[1.5625rem]">{title}</span>
      <span className="text-base font-bold">{under}</span>
    </button>
  )
}
