import type { MatId, MatKind } from '@ld/treble-top-core'
import { useGoBack } from '@ld/app-kit/router'
import { MAT_KINDS, matsOfKind } from '@ld/treble-top-core'
import { useState } from 'react'
import { BeerMat } from '@/components/art/BeerMat'
import { MatSheet } from '@/components/MatSheet'
import { PartHeading, Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { useSave } from '@/lib/save/game'

const HEADINGS: Record<MatKind, string> = { board: 'Board', dart: 'Darts', score: 'Scoring', luck: 'Luck' }

/** All 40, found or not. */
export function MatsScreen() {
  const { cabinet } = useSave()
  const goBack = useGoBack('/cabinet')
  const [open, setOpen] = useState<MatId | null>(null)

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Beer mats" onBack={goBack} />
      <ScreenBody className="gap-5">
        {MAT_KINDS.map(kind => (
          <section key={kind}>
            <PartHeading>{HEADINGS[kind]}</PartHeading>
            <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.875rem,1fr))] gap-y-1">
              {matsOfKind(kind).map(({ id, name }) => {
                const isFound = cabinet.mats.includes(id)
                return (
                  <li key={id}>
                    <button type="button" className="flex h-[3.25rem] w-full items-center justify-center" onClick={() => setOpen(id)}>
                      <BeerMat mat={id} isFound={isFound} className="h-11 w-11" />
                      <span className="sr-only">{isFound ? name : `${name}, not found yet`}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        <p className="text-base text-soft">Tap one to read it. The faded ones haven’t turned up yet.</p>
      </ScreenBody>
      <MatSheet mat={open} onClose={() => setOpen(null)} />
    </Screen>
  )
}
