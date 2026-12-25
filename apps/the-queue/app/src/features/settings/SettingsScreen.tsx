import type { Settings } from '@ld/the-queue-core'
import { SwitchRow } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router'
import { Panel } from '@/components/Panel'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isTestBuild } from '@/lib/build'
import { game, useGame, useSettings } from '@/lib/game/game'
import { haptics } from '@/lib/haptics'
import { useLessMovement } from '@/lib/less-movement'
import { PRIVACY, TICKET } from '@/lib/places'
import { askToRemind } from '@/lib/reminders'
import { useGoBack } from '@/lib/use-go-back'

// Not in a release build at all: `isTestBuild` folds to false there, and the import goes with it.
const TestingPanel = isTestBuild ? lazy(() => import('@/components/testing/TestingPanel')) : null

const BUTTON = 'btn btn-secondary min-h-12 justify-start px-4.5 text-[1.0625rem]'

/** Comfort. Every switch works at once, and is kept on this phone. */
export function SettingsScreen() {
  const goBack = useGoBack()
  const settings = useSettings()
  const lessMovement = useLessMovement()
  const [vibrates, setVibrates] = haptics.useSetting()
  const navigate = useNavigate()
  const toast = useToast()
  const hasTicket = useGame(view => view.save.ticket !== null)
  const change = (key: keyof Settings) => (isOn: boolean) => game.changeSettings({ [key]: isOn })

  async function changeReminder(isOn: boolean) {
    if (isOn && !await askToRemind()) {
      toast.push('Notifications are off for The Queue. You can switch them on in your phone’s settings.', 'error')
      return
    }
    game.changeSettings({ reminder: isOn })
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="gap-2.5 px-4.5">
        <Panel>
          <SwitchRow label="Bigger people" description="Fewer of them on screen" checked={settings.biggerPeople} onChange={change('biggerPeople')} />
          <SwitchRow label="Plain numbers" description="£84,000, never £84k" checked={settings.plainNumbers} onChange={change('plainNumbers')} />
          <SwitchRow label="Sound" description="Shuffling, tutting, tea" checked={settings.sound} onChange={change('sound')} />
          <SwitchRow label="Vibration" checked={vibrates} onChange={setVibrates} />
          <SwitchRow label="Tell me when I can afford something" description="At most twice a day" checked={settings.reminder} onChange={isOn => void changeReminder(isOn)} />
          <SwitchRow label="Less movement" description="The queue stands still" checked={lessMovement} onChange={change('lessMovement')} />
          <SwitchRow label="Buttons on the left" description="For left thumbs" checked={settings.buttonsLeft} onChange={change('buttonsLeft')} />
        </Panel>
        {hasTicket ? <button type="button" className={BUTTON} onClick={() => void navigate(TICKET)}>My ticket</button> : null}
        {TestingPanel ? <Suspense fallback={null}><TestingPanel /></Suspense> : null}
        <RestoreButton className={`mt-auto ${BUTTON}`} />
        <button type="button" className={BUTTON} onClick={() => void navigate(PRIVACY)}>{settings.counts ? 'Privacy: anonymous counts are on' : 'Privacy: nothing leaves your phone'}</button>
        <p className=" text-center text-[0.9375rem] font-medium leading-[1.35]">{`Version ${import.meta.env.VITE_APP_VERSION}`}</p>
      </ScreenBody>
    </Screen>
  )
}
