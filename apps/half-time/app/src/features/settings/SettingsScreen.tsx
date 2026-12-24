import type { Settings } from '@ld/half-time-core'
import { AboutSettings, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { useToast } from '@ld/ui'
import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { unlockPlace } from '@/lib/places'
import { changeSettings, useSave } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'
import { ColourChoice } from './ColourChoice'
import { CountingRows } from './CountingRows'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

const SWITCHES: { setting: keyof Settings, label: string, description: string }[] = [
  { setting: 'slower', label: 'Slower days', description: 'Three-quarter speed' },
  { setting: 'tapHydro', label: 'Tap instead of hold', description: 'Hydro stays on till tapped' },
  { setting: 'speak', label: 'Speak the frequency', description: 'When the band changes' },
  { setting: 'lessMovement', label: 'Less movement', description: 'No pulsing, no flowing lines' },
  { setting: 'sound', label: 'Sound', description: 'The hum, and what it does' },
]

/** Everything that can be changed, with what each one does said underneath. */
export function SettingsScreen() {
  const save = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const toast = useToast()
  const [vibration, setVibration] = haptics.useSetting()
  const hasShop = shopMode() !== 'none'

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="gap-3">
        <ColourChoice />
        <ul className="shrink-0 divide-y-2 divide-track rounded-[1.375rem] bg-white px-1 py-1">
          {SWITCHES.map(({ setting, label, description }) => (
            <SwitchRow
              key={setting}
              label={label}
              description={description}
              checked={save.settings[setting]}
              onChange={on => changeSettings({ [setting]: on })}
            />
          ))}
          <SwitchRow label="Vibration" description="A buzz under 49.5 hertz" checked={vibration} onChange={setVibration} />
          <CountingRows />
        </ul>
        {hasShop && !save.unlocked
          ? <button type="button" className="btn btn-secondary shrink-0" onClick={() => void navigate(unlockPlace('settings'))}>Open every day</button>
          : null}
        {hasShop ? <RestoreButton className="shrink-0" /> : null}
        <div className="flex shrink-0 flex-col gap-4 rounded-[1.375rem] bg-white p-3.5">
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
      </ScreenBody>
    </Screen>
  )
}
