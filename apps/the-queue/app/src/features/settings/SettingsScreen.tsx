import type { Settings } from '@ld/the-queue-core'
import type { ReactNode } from 'react'
import { SwitchRow } from '@ld/mobile-ui'
import { lazy, Suspense } from 'react'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isTestBuild } from '@/lib/build'
import { game, useSettings } from '@/lib/game/game'
import { haptics } from '@/lib/haptics'
import { useLessMovement } from '@/lib/less-movement'
import { useGoBack } from '@/lib/use-go-back'

// Not in a release build at all: `isTestBuild` folds to false there, and the import goes with it.
const TestingPanel = isTestBuild ? lazy(() => import('@/components/testing/TestingPanel')) : null

function Panel({ children }: { children: ReactNode }) {
  return <ul className="settings-panel divide-y divide-ink/20 rounded-box bg-white px-4.5 py-1.5">{children}</ul>
}

/** Comfort. Every switch works at once, and is kept on this phone. */
export function SettingsScreen() {
  const goBack = useGoBack()
  const settings = useSettings()
  const lessMovement = useLessMovement()
  const [vibrates, setVibrates] = haptics.useSetting()
  const change = (key: keyof Settings) => (isOn: boolean) => game.changeSettings({ [key]: isOn })

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="gap-2.5 px-4.5">
        <Panel>
          <SwitchRow label="Bigger people" description="Fewer of them on screen" checked={settings.biggerPeople} onChange={change('biggerPeople')} />
          <SwitchRow label="Plain numbers" description="£84,000, never £84k" checked={settings.plainNumbers} onChange={change('plainNumbers')} />
          <SwitchRow label="Vibration" checked={vibrates} onChange={setVibrates} />
          <SwitchRow label="Less movement" description="The queue stands still" checked={lessMovement} onChange={change('lessMovement')} />
          <SwitchRow label="Buttons on the left" description="For left thumbs" checked={settings.buttonsLeft} onChange={change('buttonsLeft')} />
        </Panel>
        {TestingPanel ? <Suspense fallback={null}><TestingPanel /></Suspense> : null}
        <p className="mt-auto pt-2 text-center text-[0.9375rem] font-medium leading-[1.35]">{`Version ${import.meta.env.VITE_APP_VERSION}`}</p>
      </ScreenBody>
    </Screen>
  )
}
