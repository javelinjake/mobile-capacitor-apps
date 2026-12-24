import { SwitchRow } from '@ld/mobile-ui'
import { useState } from 'react'
import { changeSettings, useSettings } from '@/lib/save/game'
import { analyticsAvailable, crashReportsAvailable, crashReportsOn, setAnalyticsConsent, setCrashReports } from '@/lib/services/telemetry'

/** What may be sent, each off until allowed. A build with nowhere to send it to shows nothing here. */
export function CountingRows() {
  const { shareCounts } = useSettings()
  const [sendsCrashes, setSendsCrashes] = useState(crashReportsOn)

  function shareThem(allowed: boolean) {
    changeSettings({ shareCounts: allowed })
    void setAnalyticsConsent(allowed)
  }

  function sendThem(allowed: boolean) {
    setSendsCrashes(allowed)
    void setCrashReports(allowed)
  }

  return (
    <>
      {analyticsAvailable
        ? <SwitchRow label="Share anonymous counts" description="Shows us which beaches are too hard" checked={shareCounts} onChange={shareThem} />
        : null}
      {crashReportsAvailable
        ? <SwitchRow label="Send crash reports" description="What broke, and nothing about you" checked={sendsCrashes} onChange={sendThem} />
        : null}
    </>
  )
}
