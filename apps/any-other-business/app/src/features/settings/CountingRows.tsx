import { SwitchRow } from '@ld/mobile-ui'
import { useState } from 'react'
import { isMockBuild } from '@/lib/build'
import { allowCounting } from '@/lib/play'
import { useSettings } from '@/lib/save/game'
import { analyticsAvailable, crashReportsAvailable, crashReportsOn, setCrashReports } from '@/lib/services/telemetry'

/** What may be sent, each off until allowed. A build with nowhere to send it to shows nothing here. */
export function CountingRows() {
  const { shareCounts } = useSettings()
  const [sendsCrashes, setSendsCrashes] = useState(crashReportsOn)

  function sendCrashes(isAllowed: boolean) {
    setSendsCrashes(isAllowed)
    void setCrashReports(isAllowed)
  }

  return (
    <>
      {analyticsAvailable || isMockBuild
        ? <SwitchRow look="tick" label="Share anonymous counts" description="Helps us bin the dull motions" checked={shareCounts === true} onChange={allowCounting} />
        : null}
      {crashReportsAvailable
        ? <SwitchRow look="tick" label="Send crash reports" description="What broke, and nothing about you" checked={sendsCrashes} onChange={sendCrashes} />
        : null}
    </>
  )
}
