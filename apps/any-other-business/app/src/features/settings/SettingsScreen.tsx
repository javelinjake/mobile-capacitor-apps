import type { Settings } from '@ld/any-other-business-core'
import { useGoBack } from '@ld/app-kit/router'
import { AboutSettings, SwitchRow } from '@ld/mobile-ui'
import { getPlatform, openInAppBrowser } from '@ld/native'
import { ConfirmDialog, useToast } from '@ld/ui'
import { lazy, Suspense, useState } from 'react'
import { RestoreButton } from '@/components/RestoreButton'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { changeSetting, forgetEverything } from '@/lib/play'
import { useSettings } from '@/lib/save/game'
import { shop } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { useLessMovement } from '@/lib/use-less-movement'
import { CountingRows } from './CountingRows'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

function VibrationRow() {
  const [isOn, setOn] = haptics.useSetting()

  function change(on: boolean) {
    setOn(on)
    telemetry.track('setting_changed', { setting: 'vibration' })
  }
  return <SwitchRow look="tick" label="Vibration" description="A thump when it’s stamped" checked={isOn} onChange={change} />
}

/** A form, naturally. Each box says underneath what ticking it does. */
function Notices() {
  const settings = useSettings()
  const isStill = useLessMovement()

  function row(setting: keyof Settings, label: string, description: string, isTicked: boolean) {
    return <SwitchRow look="tick" label={label} description={description} checked={isTicked} onChange={on => changeSetting(setting, on)} />
  }

  return (
    <ul className="notices divide-y-2 divide-dotted divide-ruled">
      {row('buttonsOnly', 'Buttons instead of swiping', 'Shows Approve and Reject only. Cards stay still.', settings.buttonsOnly)}
      {row('largePrint', 'Large print', 'Motions at 26 points', settings.largePrint)}
      {row('lessMovement', 'Less movement', 'No tilt, no stamp thud', isStill)}
      {row('showChanges', 'Show how far meters moved', 'Adds “up 8” after each vote', settings.showChanges)}
      {row('sound', 'Sound', 'Stamps, quacks, tutting', settings.sound)}
      <VibrationRow />
      <CountingRows />
    </ul>
  )
}

export function SettingsScreen() {
  const goBack = useGoBack()
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)

  function openLink(url: string) {
    openInAppBrowser(url).catch(() => toast.push('That page didn’t open. Try again when you’ve got signal.', 'error'))
  }

  function clear() {
    setAsking(false)
    forgetEverything()
    toast.push('All gone. The council has no record of you.')
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Notices and settings" onBack={goBack} />
      <ScreenBody className="gap-3.5">
        <section className="sheet-edge shrink-0 rounded-md bg-paper px-1 py-2 text-ink"><Notices /></section>
        <div className="mt-2.5 flex shrink-0 flex-col gap-2.5">
          {shop.mode() === 'none' ? null : <RestoreButton className="btn-secondary" />}
          <button type="button" className="btn btn-line" onClick={() => setAsking(true)}>Clear all progress</button>
        </div>
        <section className="flex shrink-0 flex-col gap-4 rounded-md bg-paper p-3.5 text-ink">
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
        </section>
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Clear all progress?"
        body="Every ending, regular and by-law goes, and so does the term you’re in. Your settings stay, and so does anything you’ve bought. The free term doesn’t come back."
        confirmLabel="Clear it all"
        onCancel={() => setAsking(false)}
        onConfirm={clear}
      />
    </Screen>
  )
}
