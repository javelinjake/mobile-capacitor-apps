import type { ReactNode } from 'react'
import type { Settings, Steering, View } from '@/lib/settings'
import { AboutSettings, SegmentedControl, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isMockBuild } from '@/lib/build'
import { haptics } from '@/lib/feedback/haptics'
import { changeSettings, useSettings } from '@/lib/settings'
import { MessageRows } from './MessageRows'
import { NameSheet } from './NameSheet'

const PlaytestTools = isMockBuild ? lazy(() => import('./PlaytestTools').then(m => ({ default: m.PlaytestTools }))) : null

type SwitchName = { [Key in keyof Settings]: Settings[Key] extends boolean ? Key : never }[keyof Settings]
const SWITCHES: ReadonlyArray<{ setting: SwitchName, label: string, description?: string }> = [
  { setting: 'showsNames', label: 'Name tags on ghosts' },
  { setting: 'hasClearKerbs', label: 'Stripes on kerbs', description: 'Swaps red and white for black and yellow' },
  { setting: 'hasSound', label: 'Engine sound' },
]

const LIST = 'settings-list -mx-4.5 flex flex-col divide-y-2 divide-line border-line'

function ChoiceRow({ label, description, children }: { label: string, description: string, children: ReactNode }) {
  return (
    <li className="flex min-h-16 items-center justify-between gap-2 px-4 py-2.5">
      <span className="min-w-0">
        <span className="block text-base font-semibold">{label}</span>
        <span className="block text-sm text-base-content/70">{description}</span>
      </span>
      <span className="w-37 shrink-0">{children}</span>
    </li>
  )
}

/** How it looks, steers, sounds and buzzes. Kept on this phone. */
export function SettingsScreen({ name, onBack }: { name: string | null, onBack: () => void }) {
  const navigate = useNavigate()
  const settings = useSettings()
  const [vibration, setVibration] = haptics.useSetting()
  const [isNaming, setNaming] = useState(false)

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Settings" onBack={onBack} />
      <ScreenBody>
        <ul className={LIST}>
          <ChoiceRow label="View" description="Still keeps north at the top">
            <SegmentedControl label="View" value={settings.view} options={[{ value: 'turning', label: 'Turning' }, { value: 'still', label: 'Still' }]} onChange={view => changeSettings({ view: view as View })} />
          </ChoiceRow>
          <ChoiceRow label="Steering" description="Sides, or slide one thumb">
            <SegmentedControl label="Steering" value={settings.steering} options={[{ value: 'sides', label: 'Sides' }, { value: 'slide', label: 'Slide' }]} onChange={steering => changeSettings({ steering: steering as Steering })} />
          </ChoiceRow>
          <SwitchRow label="Slower car" description="Three quarters speed. Times go in their own table." checked={settings.pace === 'slower'} onChange={isSlower => changeSettings({ pace: isSlower ? 'slower' : 'normal' })} />
          {SWITCHES.map(({ setting, label, description }) => (
            <SwitchRow key={setting} label={label} {...(description ? { description } : {})} checked={settings[setting]} onChange={isOn => changeSettings({ [setting]: isOn })} />
          ))}
          <SwitchRow label="Vibration" description="A buzz as you cross the line" checked={vibration} onChange={setVibration} />
          <MessageRows />
          <SettingsRow label="Change my name" value={name ?? 'Not set'} onClick={() => setNaming(true)} />
          <SettingsRow label="Privacy" onClick={() => void navigate('/privacy')} />
        </ul>
        <div className="mt-6 flex flex-col gap-4">
          <AboutSettings
            links={[
              { label: 'Privacy policy', url: import.meta.env.VITE_PRIVACY_URL },
              { label: 'Terms of use', url: import.meta.env.VITE_TERMS_URL },
              { label: 'Help and support', url: import.meta.env.VITE_SUPPORT_URL },
            ]}
            version={import.meta.env.VITE_APP_VERSION}
            build={import.meta.env.VITE_APP_BUILD}
            platform={getPlatform()}
            onOpen={url => void openInAppBrowser(url)}
          />
          {PlaytestTools ? <Suspense fallback={null}><PlaytestTools /></Suspense> : null}
        </div>
      </ScreenBody>
      <NameSheet open={isNaming} name={name ?? ''} onClose={() => setNaming(false)} />
    </Screen>
  )
}
