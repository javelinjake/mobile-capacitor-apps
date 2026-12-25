import type { Settings } from '@ld/two-point-two-core'
import { AboutSettings, BottomSheet, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { newSave } from '@ld/two-point-two-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { howPlace } from '@/lib/places'
import { changeSettings, game, useSave } from '@/lib/save/game'
import { hasRealAds, openAdChoices } from '@/lib/services/ads'
import { shopMode } from '@/lib/services/shop'
import { useLessMovement } from '@/lib/use-less-movement'
import { useRestoring } from '@/lib/use-restoring'
import { CountingRows } from './CountingRows'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

const HANDS: { setting: keyof Settings, label: string, description: string }[] = [
  { setting: 'bigTargets', label: 'Big targets', description: 'Easier to hit, same clock' },
  { setting: 'oneFinger', label: 'One finger at a time', description: 'Tap to hold. Its own table.' },
  { setting: 'leftHanded', label: 'Left-handed', description: 'Swaps the jack and the gun' },
]
const PRIVACY = import.meta.env.VITE_PRIVACY_URL

/** Everything that can be changed, with what each one does said underneath. */
export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings, unlocked } = useSave()
  const navigate = useNavigate()
  const toast = useToast()
  const isStill = useLessMovement()
  const { isAsking: isRestoring, restoreIt } = useRestoring()
  const [clicks, setClicks] = haptics.useSetting()
  const [isAsking, setAsking] = useState(false)
  const [isReading, setReading] = useState(false)

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  function forgetTimes() {
    setAsking(false)
    // What has been paid for stays, and so does how they like to play. So do today's go and the ones before it: a day has
    // one, and rubbing out a bad one would be another.
    game.change(save => ({ ...newSave(), unlocked: save.unlocked, car: save.car, hasLearned: save.hasLearned, dailies: save.dailies, mates: save.mates, name: save.name, sessions: save.sessions, lastAdAt: save.lastAdAt, settings: save.settings }))
    toast.push('All gone. Clean sheet.')
  }

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Settings" onBack={onBack} />
      <ScreenBody className="rows gap-4">
        <div className="flex flex-col gap-2">
          <ul className="shrink-0 divide-y divide-line overflow-hidden rounded-box bg-white">
            {HANDS.map(({ setting, label, description }) => (
              <SwitchRow key={setting} label={label} description={description} checked={settings[setting] === true} onChange={on => changeSettings({ [setting]: on })} />
            ))}
            <SwitchRow label="Clicks" description="You can feel the nut loosen" checked={clicks} onChange={setClicks} />
            <SwitchRow label="Sound" description="Gun, jack, one cheer" checked={settings.sound} onChange={sound => changeSettings({ sound })} />
            <SwitchRow label="Less movement" description="Nothing shakes" checked={isStill} onChange={lessMovement => changeSettings({ lessMovement })} />
            <CountingRows />
          </ul>
          <p className="px-1 text-[0.9375rem] leading-snug">Two phones can differ by a few thousandths of a second. If you lose by two, blame the phone.</p>
        </div>
        <ul className="shrink-0 divide-y divide-line overflow-hidden rounded-box bg-white">
          <SettingsRow label="How it’s done" onClick={() => void navigate(howPlace())} />
          {shopMode() === 'none' ? null : <SettingsRow label="Restore purchase" disabled={isRestoring} onClick={restoreIt} />}
          {hasRealAds() && !unlocked ? <SettingsRow label="Ad choices" onClick={() => void openAdChoices()} /> : null}
          <SettingsRow label="Privacy: your times stay on this phone" onClick={() => setReading(true)} />
          <SettingsRow label="Forget my times" onClick={() => setAsking(true)} />
        </ul>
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
      </ScreenBody>
      <BottomSheet open={isReading} title="Privacy" onClose={() => setReading(false)}>
        <div className="flex flex-col gap-3 text-lg leading-snug">
          <p>There’s no account. Your times, your name and your mates’ times are kept on this phone and nowhere else.</p>
          <p>A time only leaves it when you send one to somebody, and then it goes in your own message.</p>
          {hasRealAds() && !unlocked ? <p>The adverts come from Google, which sees what any advert sees. Ad choices, in Settings, says how much. Clearing the pit lane stops them altogether.</p> : null}
          {PRIVACY ? <button type="button" className="btn w-full bg-pit" onClick={() => openLink(PRIVACY)}>Read the whole policy</button> : null}
        </div>
      </BottomSheet>
      <ConfirmDialog
        open={isAsking}
        title="Forget your times?"
        body="Your best, your usual and the chart go from this phone, and they can’t be brought back. The daily tables and anything you’ve bought stay."
        confirmLabel="Forget them"
        onCancel={() => setAsking(false)}
        onConfirm={forgetTimes}
      />
    </Screen>
  )
}
