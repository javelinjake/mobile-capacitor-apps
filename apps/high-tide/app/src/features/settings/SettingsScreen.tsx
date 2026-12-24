import type { Settings } from '@ld/high-tide-core'
import { newSave } from '@ld/high-tide-core'
import { AboutSettings, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { ConfirmDialog, useToast } from '@ld/ui'
import { lazy, Suspense, useState } from 'react'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { changeSettings, game, useSave } from '@/lib/save/game'
import { hasRealAds, openAdChoices } from '@/lib/services/ads'
import { canRemind, turnReminderOff, turnReminderOn } from '@/lib/services/reminder'
import { shopMode } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'
import { CountingRows } from './CountingRows'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

const COMFORTS: { setting: keyof Settings, label: string, description: string }[] = [
  { setting: 'fasterTides', label: 'Faster tides', description: 'Double speed once the tide starts' },
  { setting: 'outline', label: 'Outline the walls', description: 'Dark edges round everything you’ve built' },
  { setting: 'tapInstead', label: 'Tap instead of drag', description: 'Tap where a scoop starts, then where it ends' },
]
const PRIVACY = import.meta.env.VITE_PRIVACY_URL

/** Everything that can be changed, with what each one does said underneath. */
export function SettingsScreen() {
  const { settings, unlocked } = useSave()
  const goBack = useGoBack()
  const toast = useToast()
  const [shakes, setShakes] = haptics.useSetting()
  const [isAsking, setAsking] = useState(false)

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  function remind(on: boolean) {
    if (!on) {
      void turnReminderOff()
      return
    }
    void turnReminderOn().then((isOn) => {
      if (!isOn)
        toast.push('Your phone’s set to block it. Allow notifications for High Tide in the phone’s settings.')
    })
  }

  function rubOut() {
    setAsking(false)
    // What has been paid for stays, and so does how they like to play.
    game.change(save => ({ ...newSave(), unlocked: save.unlocked, settings: save.settings }))
    toast.push('All gone. The sand’s flat again.')
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="on-panel">
        <ul className="-mx-4 shrink-0 divide-y-[3px] divide-panel-line">
          <SwitchRow label="Sea sounds" checked={settings.sound} onChange={sound => changeSettings({ sound })} />
          <SwitchRow label="Shake when a wave hits" checked={shakes} onChange={setShakes} />
          {COMFORTS.map(({ setting, label, description }) => (
            <SwitchRow key={setting} label={label} description={description} checked={settings[setting]} onChange={on => changeSettings({ [setting]: on })} />
          ))}
          {canRemind() ? <SwitchRow label="Tell me about today’s beach" description="At 08:00" checked={settings.remind} onChange={remind} /> : null}
          <CountingRows />
        </ul>
        <div className="mt-3 flex shrink-0 flex-col items-start border-t-[3px] border-panel-line pt-2 [&>.btn]:-ml-3">
          {hasRealAds() && !unlocked ? <button type="button" className="btn btn-link" onClick={() => void openAdChoices()}>Ad choices</button> : null}
          {PRIVACY ? <button type="button" className="btn btn-link" onClick={() => openLink(PRIVACY)}>Privacy</button> : null}
          {shopMode() === 'none' ? null : <RestoreButton />}
          <button type="button" className="btn btn-link" onClick={() => setAsking(true)}>Rub out all my progress</button>
        </div>
        <div className="mt-4 flex shrink-0 flex-col gap-4">
          <AboutSettings
            links={[
              { label: 'Terms of use', url: import.meta.env.VITE_TERMS_URL },
              { label: 'Help and support', url: import.meta.env.VITE_SUPPORT_URL },
            ]}
            version={import.meta.env.VITE_APP_VERSION}
            build={import.meta.env.VITE_APP_BUILD}
            platform={getPlatform()}
            onOpen={openLink}
          />
          {PlaytestTools ? <Suspense fallback={null}><PlaytestTools /></Suspense> : null}
        </div>
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Rub it all out?"
        body="Every star, all your digging and the daily table go from this phone, and they can’t be brought back. Anything you’ve bought stays."
        confirmLabel="Rub it out"
        onCancel={() => setAsking(false)}
        onConfirm={rubOut}
      />
    </Screen>
  )
}
