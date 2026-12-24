import type { Settings } from '@ld/thatll-do-core'
import type { ReactNode } from 'react'
import { AboutSettings, SegmentedControl, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { hasNoAds, startAgain } from '@ld/thatll-do-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import { LeaveTable } from '@/components/LeaveTable'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { noAdsPlace } from '@/lib/places'
import { changeSettings, game, useSave } from '@/lib/save/game'
import { hasAdChoices, openAdChoices } from '@/lib/services/ads'
import { shopMode } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'
import { CountingRows } from './CountingRows'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

type Switch = Exclude<{ [Key in keyof Settings]: Settings[Key] extends boolean ? Key : never }[keyof Settings], 'shareCounts'>

const SWITCHES: { setting: Switch, label: string, description?: string }[] = [
  { setting: 'noDusk', label: 'No dusk', description: 'Take as long as you like. No third star.' },
  { setting: 'fearRing', label: 'Show the fear ring', description: 'Draws how close is too close' },
  { setting: 'outline', label: 'Outline the sheep', description: 'Dark edges, easier to spot on grass' },
  { setting: 'shake', label: 'Shake when sheep scatter' },
  { setting: 'baas', label: 'Baas', description: 'And every other sound' },
]

function Steering() {
  const { steering } = useSave().settings
  return (
    <li className="flex items-center justify-between gap-3 py-4">
      <span className="min-w-0">
        <span className="block text-[1.1875rem] font-bold leading-tight">Steering</span>
        <span className="block text-[1.0625rem] font-medium leading-snug">Drag, or run to your finger</span>
      </span>
      <div className="steering w-[9.5rem] shrink-0">
        <SegmentedControl
          label="Steering"
          options={[{ value: 'drag', label: 'Drag' }, { value: 'finger', label: 'Finger' }]}
          value={steering}
          onChange={next => changeSettings({ steering: next === 'finger' ? 'finger' : 'drag' })}
        />
      </div>
    </li>
  )
}

const LinkButton = ({ onPress, children }: { onPress: () => void, children: ReactNode }) => <button type="button" className="btn btn-plain border-0 px-0" onClick={onPress}>{children}</button>

/** The underlined words under the switches. */
function Links({ onLink }: { onLink: (url: string) => void }) {
  const save = useSave()
  const navigate = useNavigate()
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)
  const hasShop = shopMode() !== 'none'
  const privacy = import.meta.env.VITE_PRIVACY_URL

  return (
    <div className="flex flex-col items-start gap-0.5 py-2">
      {hasShop && !hasNoAds(save) ? <LinkButton onPress={() => void navigate(noAdsPlace('settings'))}>No ads</LinkButton> : null}
      {hasAdChoices() ? <LinkButton onPress={() => void openAdChoices().catch(() => toast.push('That didn’t open. Try again when you’ve got signal.', 'error'))}>Ad choices</LinkButton> : null}
      {privacy ? <LinkButton onPress={() => onLink(privacy)}>Privacy</LinkButton> : null}
      {hasShop ? <RestoreButton className="border-0 px-0" /> : null}
      {save.entry ? <LeaveTable words="Take me off the trial table" className="btn btn-plain border-0 px-0" /> : null}
      <LinkButton onPress={() => setAsking(true)}>Start my flock again</LinkButton>
      <ConfirmDialog
        open={isAsking}
        title="Start again with ten sheep?"
        body={`Your ${save.flock} sheep and every star go, and they can’t be brought back. Your dogs, what you’ve bought and your trials all stay.`}
        confirmLabel="Start again"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          game.change(startAgain)
          toast.push('Ten sheep and a field. Off you go.')
        }}
      />
    </div>
  )
}

/** Everything that can be changed, with what each one does said underneath. */
export function SettingsScreen() {
  const save = useSave()
  const goBack = useGoBack()
  const toast = useToast()
  const [vibration, setVibration] = haptics.useSetting()

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  return (
    <Screen onBack={goBack} isWide insetBottom={false}>
      <div className="mx-auto w-full max-w-[34rem] pb-2"><TitleBar title="Settings" onBack={goBack} /></div>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain rounded-t-[1.875rem] bg-base-100">
        <div className="mx-auto w-full max-w-[34rem] px-[1.125rem] pt-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
          <ul className="settings-rows divide-y-[3px] divide-quiet border-b-[3px] border-quiet">
            <Steering />
            {SWITCHES.map(({ setting, label, description }) => (
              <SwitchRow key={setting} label={label} description={description} checked={save.settings[setting]} onChange={on => changeSettings({ [setting]: on })} />
            ))}
            <SwitchRow label="Vibration" description="When they scatter, and when the gate shuts" checked={vibration} onChange={setVibration} />
            <SwitchRow label="Less movement" description="The picture stays still. The sheep don’t." checked={save.settings.lessMovement} onChange={on => changeSettings({ lessMovement: on })} />
            <CountingRows />
          </ul>
          <Links onLink={openLink} />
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
          {PlaytestTools ? <div className="pt-5"><Suspense fallback={null}><PlaytestTools /></Suspense></div> : null}
        </div>
      </main>
    </Screen>
  )
}
