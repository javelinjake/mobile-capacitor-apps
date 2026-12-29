import type { Settings } from '@ld/flea-market-core'
import { useGoBack } from '@ld/app-kit/router'
import { AboutSettings, SettingsGroup, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { ConfirmDialog, useToast } from '@ld/ui'
import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { HOME, unlockPlace } from '@/lib/places'
import { changeSettings, useSave } from '@/lib/save/game'
import { startAgain } from '@/lib/save/play'
import { shopMode } from '@/lib/services/shop'
import { CountingRows } from './CountingRows'
import { Credits } from './Credits'
import { MyTables } from './MyTables'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

type Switch = Exclude<keyof Settings, 'shareCounts'>
interface Choice { setting: Switch, label: string, description: string }
const NOISES: Choice[] = [
  { setting: 'voices', label: 'Voices', description: 'Everyone mumbles in their own way' },
  { setting: 'sounds', label: 'Sounds', description: 'China, clocks and coins' },
  { setting: 'music', label: 'Music', description: 'It gets fuller as the hall does' },
]
const HELPS: Choice[] = [
  { setting: 'names', label: 'Names on everything', description: 'Words under each picture' },
  { setting: 'nobodyLeaves', label: 'Nobody leaves', description: 'People wait as long as you like, except on Sundays' },
  { setting: 'buttons', label: 'Buttons, not a slider', description: 'Up and down a pound at a time' },
  { setting: 'wouldHavePaid', label: 'Show what they’d have paid', description: 'After you’ve sold it' },
]

/** Everything that can be changed, with what each one does said underneath. */
export function SettingsScreen() {
  const { settings, unlocked } = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const toast = useToast()
  const [buzzes, setBuzzes] = haptics.useSetting()
  const [isAsking, setAsking] = useState(false)
  const isForSale = shopMode() !== 'none'

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  const switchFor = ({ setting, label, description }: Choice) => (
    <SwitchRow key={setting} label={label} description={description} checked={settings[setting]} onChange={on => changeSettings({ [setting]: on })} />
  )

  return (
    <Screen onBack={goBack} background="bg-base-100">
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="gap-6">
        <SettingsGroup label="Noise">
          {NOISES.map(switchFor)}
          <SwitchRow label="Buzz" description="When you make something, or somebody storms off" checked={buzzes} onChange={setBuzzes} />
        </SettingsGroup>
        <SettingsGroup label="Making it easier">
          {HELPS.map(switchFor)}
          <CountingRows />
        </SettingsGroup>
        {isForSale
          ? (
              <div className="flex flex-col gap-2.5">
                {unlocked ? null : <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(unlockPlace('settings'))}>Get the whole hall</button>}
                <RestoreButton className="btn btn-neutral w-full">Restore a purchase</RestoreButton>
              </div>
            )
          : null}
        <MyTables />
        <SettingsGroup label="Start again">
          <SettingsRow label="Start again from day one" description="Your notebook and the hall start again too" destructive onClick={() => setAsking(true)} />
        </SettingsGroup>
        <AboutSettings
          links={[
            { label: 'Privacy', url: import.meta.env.VITE_PRIVACY_URL },
            { label: 'Terms of use', url: import.meta.env.VITE_TERMS_URL },
            { label: 'Help and support', url: import.meta.env.VITE_SUPPORT_URL },
          ]}
          version={import.meta.env.VITE_APP_VERSION}
          build={import.meta.env.VITE_APP_BUILD}
          platform={getPlatform()}
          onOpen={openLink}
        />
        <Credits />
        {PlaytestTools ? <Suspense fallback={null}><PlaytestTools /></Suspense> : null}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Start again from day one?"
        body="The hall, the money, the notebook and everything you’ve found go back to the start. What you’ve bought stays bought, and your Sundays stay on their tables."
        confirmLabel="Start again"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          startAgain()
          void navigate(HOME)
        }}
      />
    </Screen>
  )
}
