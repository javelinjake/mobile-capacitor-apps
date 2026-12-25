import { useGoBack } from '@ld/app-kit/router'
import { AboutSettings, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { moveHim, setFridge, slowHim, townName } from '@ld/mother-dough-core'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { useToast } from '@ld/ui'
import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { timeNow } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { NAME, PRIVACY, TOWN } from '@/lib/places'
import { changeSettings, game, useSave } from '@/lib/save/game'
import { canRemind, turnRemindersOff, turnRemindersOn } from '@/lib/services/reminders'
import { shopMode } from '@/lib/services/shop'
import { CountingRows } from './CountingRows'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

/** Everything that can be changed. The ones about him first, and only when there is one. */
export function SettingsScreen() {
  const { starter, settings } = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const toast = useToast()
  const [vibrates, setVibrates] = haptics.useSetting()

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  async function remind(on: boolean) {
    if (!on)
      turnRemindersOff()
    else if (!await turnRemindersOn())
      toast.push('Your phone said no. You can let him in its settings.')
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="gap-3">
        <ul className="flex flex-col divide-y divide-base-300 rounded-[1.25rem] bg-base-100 py-1.5 [&_.text-base]:text-lg [&_.text-base]:font-bold">
          {starter
            ? (
                <>
                  {canRemind ? <SwitchRow label="Tell me when he’s doubled" description="Never at night" checked={settings.reminders === 'on'} onChange={on => void remind(on)} /> : null}
                  <SwitchRow label="Slow him down" description="For busy weeks" checked={starter.slow} onChange={on => game.change(save => slowHim(save, on, timeNow()))} />
                  <SwitchRow label="Holiday fridge" description="He sleeps until you’re back" checked={starter.fridgeSince !== undefined} onChange={on => game.change(save => setFridge(save, on, timeNow()))} />
                  <SwitchRow
                    label="Show my town"
                    description={starter.town ? `Everybody sees ${townName(starter.town)}` : 'Off means just “somewhere”'}
                    checked={starter.town !== undefined}
                    onChange={on => on ? void navigate(TOWN) : game.change(save => moveHim(save, null))}
                  />
                  {starter.town ? <SettingsRow label="Pick another town" onClick={() => void navigate(TOWN)} /> : null}
                  <SettingsRow label="Change his name" value={starter.name} onClick={() => void navigate(NAME)} />
                </>
              )
            : null}
          <SwitchRow label="Sound" description="Blips, glugs and a yawn" checked={settings.sound} onChange={sound => changeSettings({ sound })} />
          <SwitchRow label="Vibration" description="A tick when you press something" checked={vibrates} onChange={setVibrates} />
          <SwitchRow label="Less movement" description="Bubbles stay still" checked={settings.lessMovement} onChange={lessMovement => changeSettings({ lessMovement })} />
          <CountingRows />
        </ul>
        {shopMode() === 'none' ? null : <RestoreButton className="btn btn-plain" />}
        <button type="button" className="btn btn-plain" onClick={() => void navigate(PRIVACY)}>Privacy: what we keep</button>
        <AboutSettings
          links={[
            { label: 'Privacy policy', url: import.meta.env.VITE_PRIVACY_URL },
            { label: 'Terms of use', url: import.meta.env.VITE_TERMS_URL },
            { label: 'Help and support', url: import.meta.env.VITE_SUPPORT_URL },
          ]}
          version={import.meta.env.VITE_APP_VERSION}
          build={import.meta.env.VITE_APP_BUILD}
          platform={getPlatform()}
          onOpen={openLink}
        />
        {PlaytestTools ? <Suspense fallback={null}><PlaytestTools /></Suspense> : null}
      </ScreenBody>
    </Screen>
  )
}
