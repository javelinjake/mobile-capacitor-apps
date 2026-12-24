import type { Settings } from '@ld/treble-top-core'
import type { ReactNode } from 'react'
import { useGoBack } from '@ld/app-kit/router'
import { AboutSettings, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { useToast } from '@ld/ui'
import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { ThrowChoice } from '@/components/ThrowChoice'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { unlockPlace, WARM_UP_AGAIN } from '@/lib/places'
import { changeSettings, useSave } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { CountingRows } from './CountingRows'
import { Credits } from './Credits'
import { MyTables } from './MyTables'
import { StrengthSlider } from './StrengthSlider'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

type Switch = Exclude<keyof Settings, 'strength' | 'tapToThrow' | 'shareCounts'>
const COMFORTS: { setting: Switch, label: string, description: string }[] = [
  { setting: 'leftHanded', label: 'Left-handed', description: 'Moves the sight off your thumb' },
  { setting: 'sayTheScore', label: 'Say the score out loud', description: 'Reads every dart' },
  { setting: 'markRedBeds', label: 'Mark red beds with a line', description: 'Easier to tell from green' },
]
const NOISES: { setting: Switch, label: string, description: string }[] = [
  { setting: 'sound', label: 'Sound', description: 'Darts, the bell and the pub' },
  { setting: 'crowd', label: 'Crowd noise', description: 'It goes quiet when one dart can win' },
]

/** Everything that can be changed, with what each one does said underneath. */
export function SettingsScreen() {
  const save = useSave()
  const { settings } = save
  const goBack = useGoBack()
  const navigate = useNavigate()
  const toast = useToast()
  const [shakes, setShakes] = haptics.useSetting()
  const isForSale = shopMode() !== 'none'

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  const switchFor = ({ setting, label, description }: typeof COMFORTS[number]) => (
    <SwitchRow key={setting} label={label} description={description} checked={settings[setting]} onChange={on => changeSettings({ [setting]: on })} />
  )

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Settings" onBack={goBack} />
      <ScreenBody className="gap-6">
        <ul className="-mx-4 flex flex-col divide-y-2 divide-groove">
          <Row label="Throw" description="Tap swaps the flick for a moving bar"><div className="w-40"><ThrowChoice /></div></Row>
          {settings.tapToThrow ? null : <StrengthSlider />}
          {COMFORTS.map(switchFor)}
          <SwitchRow label="Shake on a hit" description="Harder for a treble" checked={shakes} onChange={setShakes} />
          {NOISES.map(switchFor)}
          <CountingRows />
        </ul>
        <div className="flex flex-col gap-3">
          <button type="button" className="btn btn-neutral w-full" onClick={() => void navigate(WARM_UP_AGAIN)}>Warm up again</button>
          {isForSale && !save.unlocked ? <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(unlockPlace('settings'))}>Get the last pub and every mat</button> : null}
          {isForSale ? <RestoreButton className="btn btn-neutral w-full">Restore my purchase</RestoreButton> : null}
        </div>
        <MyTables />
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
        <Credits />
        {PlaytestTools ? <Suspense fallback={null}><PlaytestTools /></Suspense> : null}
      </ScreenBody>
    </Screen>
  )
}

function Row({ label, description, children }: { label: string, description: string, children: ReactNode }) {
  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{label}</span>
        <span className="block text-sm text-base-content/90">{description}</span>
      </span>
      {children}
    </li>
  )
}
