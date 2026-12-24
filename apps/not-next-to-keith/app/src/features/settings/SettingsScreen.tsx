import type { Settings } from '@ld/not-next-to-keith-core'
import { AboutSettings, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { useToast } from '@ld/ui'
import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { noAdsPlace } from '@/lib/places'
import { changeSettings, useSave } from '@/lib/save/game'
import { hasRealAds, openAdChoices } from '@/lib/services/ads'
import { canRemind } from '@/lib/services/reminder'
import { shopMode } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'
import { CountingRows } from './CountingRows'
import { ReminderRows } from './ReminderRows'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

type Switch = { [Key in keyof Settings]: Settings[Key] extends boolean ? Key : never }[keyof Settings]

const TABLE_SWITCHES: { setting: Switch, label: string, description: string }[] = [
  { setting: 'showClashes', label: 'Show clashes straight away', description: 'Or check when you’re ready' },
  { setting: 'names', label: 'Names under faces', description: 'Everyone wears a badge' },
  { setting: 'patterns', label: 'Patterns as well as colour', description: 'Ticks, crosses and hatching' },
  { setting: 'largerClues', label: 'Larger clues', description: 'Clues at 20 points' },
  { setting: 'lessMovement', label: 'Less movement', description: 'No confetti, no wobble' },
  { setting: 'sound', label: 'Sound', description: 'Cutlery, chairs, a cough' },
]

/** Everything that can be changed, with what each one does said underneath. */
export function SettingsScreen() {
  const save = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const toast = useToast()
  const [vibration, setVibration] = haptics.useSetting()

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="gap-3.5">
        <ul className="shrink-0 divide-y-2 divide-base-300 rounded-box bg-base-100 px-1 py-1.5 text-base-content settings-paper">
          {canRemind() ? <ReminderRows /> : null}
          {TABLE_SWITCHES.map(({ setting, label, description }) => (
            <SwitchRow
              key={setting}
              label={label}
              description={description}
              checked={save.settings[setting]}
              onChange={on => changeSettings({ [setting]: on })}
            />
          ))}
          <SwitchRow label="Vibration" description="A small buzz when somebody’s upset" checked={vibration} onChange={setVibration} />
          <CountingRows />
        </ul>
        {shopMode() !== 'none' && !save.noAds
          ? <button type="button" className="btn btn-secondary shrink-0" onClick={() => void navigate(noAdsPlace('settings'))}>Remove ads</button>
          : null}
        <div className="flex shrink-0 gap-2.5 empty:hidden">
          {shopMode() === 'none' ? null : <RestoreButton className="btn-evening flex-1" />}
          {hasRealAds() && !save.noAds
            ? <button type="button" className="btn btn-evening flex-1 px-2 text-base" onClick={() => void openAdChoices()}>Ad choices</button>
            : null}
        </div>
        <div className="flex shrink-0 flex-col gap-4 rounded-box bg-base-100 p-3.5 text-base-content settings-paper">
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
        </div>
        <p className="text-center text-base text-mint">Any resemblance to your Keith is his fault</p>
      </ScreenBody>
    </Screen>
  )
}
