import { SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { openInAppBrowser } from '@ld/native'
import { Panel } from '@/components/Panel'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { game, useSettings } from '@/lib/game/game'
import { allowCounts, canCount } from '@/lib/services/counts'
import { useGoBack } from '@/lib/use-go-back'

/** Every count there is, in plain words. The list the code keeps to is in lib/services/counts.ts. */
const COUNTED = [
  'Which places the queue has reached, and how long it took',
  'Which rumours were spread, or left for later',
  'Whether you’ve seen the price, and whether you’ve paid it',
  'Whether you’ve finished, and how many days it took',
]

const PAGES = [
  { label: 'Privacy policy', url: import.meta.env.VITE_PRIVACY_URL?.trim() },
  { label: 'Terms', url: import.meta.env.VITE_TERMS_URL?.trim() },
  { label: 'Help', url: import.meta.env.VITE_SUPPORT_URL?.trim() },
].flatMap(({ label, url }) => url ? [{ label, url }] : [])

/** What leaves the phone: nothing, until they say so here. */
export function PrivacyScreen() {
  const goBack = useGoBack()
  const { counts } = useSettings()

  function change(isOn: boolean) {
    game.changeSettings({ counts: isOn })
    void allowCounts(isOn)
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Privacy" onBack={goBack} />
      <ScreenBody className="gap-4 px-4.5 text-lg font-medium leading-[1.4]">
        <p>There are no accounts and no ads. The queue is saved on this phone and nowhere else.</p>
        {canCount
          ? (
              <>
                <Panel><SwitchRow label="Send anonymous counts" description="Off unless you switch it on" checked={counts} onChange={change} /></Panel>
                <div>
                  <h2 className="pb-1.5 font-extrabold">What’s counted, if it’s on</h2>
                  <ul className="flex list-disc flex-col gap-1 pl-5.5">
                    {COUNTED.map(line => <li key={line}>{line}</li>)}
                  </ul>
                </div>
                <p>Nothing you type is ever sent.</p>
              </>
            )
          : null}
        <p>If you look at the price or buy the rest, your phone’s store knows, and so does RevenueCat, which looks after the purchase.</p>
        {PAGES.length > 0
          ? <Panel>{PAGES.map(({ label, url }) => <SettingsRow key={label} label={label} onClick={() => void openInAppBrowser(url)} />)}</Panel>
          : null}
      </ScreenBody>
    </Screen>
  )
}
