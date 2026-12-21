import { SettingsGroup, SwitchRow } from '@ld/mobile-ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { Heading, Screen } from '@/components/boxlid/Screen'
import { haptics } from '@/lib/feedback/haptics'
import { crashReportsAvailable, crashReportsOn, setCrashReports } from '@/lib/telemetry/crash-reports'

/** The few settings this app has. Kept on this device only. */
export function SettingsScreen() {
  const [vibration, setVibration] = haptics.useSetting()
  const [crashReports, setCrashReportsState] = useState(crashReportsOn)
  return (
    <Screen label="Settings">
      <Heading size="lg">Settings</Heading>
      <SettingsGroup label="Feel" footer="Kept on this phone. A phone with vibration turned off in its own settings will not buzz either way.">
        <SwitchRow label="Vibration" description="A tick on every press, and a countdown you can feel" checked={vibration} onChange={setVibration} />
      </SettingsGroup>
      {/* Off until the player turns it on: nothing is sent, and no SDK loads, before that. */}
      {crashReportsAvailable
        ? (
            <SettingsGroup label="Privacy">
              <SwitchRow
                label="Send crash reports"
                description="When the app breaks, tell us what went wrong. Nothing about your room or your answers."
                checked={crashReports}
                onChange={(next) => {
                  setCrashReportsState(next)
                  void setCrashReports(next)
                }}
              />
            </SettingsGroup>
          )
        : null}
      <Link to="/" className="rs-link mt-auto">Back</Link>
    </Screen>
  )
}
