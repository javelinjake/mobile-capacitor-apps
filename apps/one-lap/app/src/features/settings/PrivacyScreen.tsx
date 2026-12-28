import { SwitchRow } from '@ld/mobile-ui'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { clearUserData } from '@/app/session-data'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { changeSettings, useSettings } from '@/lib/settings'
import { analyticsAvailable, crashReportsAvailable, crashReportsOn, setAnalyticsConsent, setCrashReports } from '@/lib/telemetry/telemetry'
import { useAuthStore } from '@/stores/auth.store'

const HEADING = 'font-race text-3xl font-extrabold text-you'

/** What the game knows, what it may count, and the way to make it all go away. */
export function PrivacyScreen({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { sharesCounts } = useSettings()
  const [sendsCrashes, setSendsCrashes] = useState(crashReportsOn)
  const [isDeleting, setDeleting] = useState(false)

  async function deleteEverything() {
    setDeleting(false)
    const { userId, deleteAccount } = useAuthStore.getState()
    try {
      await deleteAccount()
      if (userId)
        await clearUserData(userId)
      void navigate('/', { replace: true })
    }
    catch {
      toast.push('That didn’t get through, so nothing’s been deleted. Check your signal and try again.', 'error')
    }
  }

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Privacy" onBack={onBack} />
      <ScreenBody className="gap-6 text-lg leading-snug">
        <section>
          <h2 className={HEADING}>What we keep</h2>
          <p>A first name, a car colour and your laps. No email, no contacts, and nothing that follows you into other apps.</p>
          <p className="mt-2">Your group sees your name, your car and your best lap of each day. Leave a group and your times come out of it.</p>
        </section>
        {analyticsAvailable || crashReportsAvailable
          ? (
              <section>
                <h2 className={HEADING}>What you can send</h2>
                <ul className="settings-list -mx-4.5 mt-1 flex flex-col divide-y-2 divide-line">
                  {analyticsAvailable
                    ? (
                        <SwitchRow
                          label="Share anonymous counts"
                          description="Days opened, laps finished, bests beaten, groups joined, and seasons looked at and bought"
                          checked={sharesCounts}
                          onChange={(isAllowed) => {
                            changeSettings({ sharesCounts: isAllowed })
                            void setAnalyticsConsent(isAllowed)
                          }}
                        />
                      )
                    : null}
                  {crashReportsAvailable
                    ? (
                        <SwitchRow
                          label="Send crash reports"
                          description="What broke, and nothing about you"
                          checked={sendsCrashes}
                          onChange={(isAllowed) => {
                            setSendsCrashes(isAllowed)
                            void setCrashReports(isAllowed)
                          }}
                        />
                      )
                    : null}
                </ul>
              </section>
            )
          : null}
        <section>
          <h2 className={HEADING}>Delete my account</h2>
          <p>Your name and laps go for good, from every group. A season you’ve bought stays with your shop account, and can be restored.</p>
          <button type="button" className="btn btn-side mt-3 w-full" onClick={() => setDeleting(true)}>Delete my account</button>
        </section>
      </ScreenBody>
      <ConfirmDialog
        open={isDeleting}
        title="Delete your account?"
        body="Every lap you’ve driven goes with it, and it can’t be undone."
        confirmLabel="Delete it"
        onConfirm={() => void deleteEverything()}
        onCancel={() => setDeleting(false)}
      />
    </Screen>
  )
}
