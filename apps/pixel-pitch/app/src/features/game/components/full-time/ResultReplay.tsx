import type { ReportMoment } from '@ld/pixel-pitch-core'
import { ScreenDialog } from '@ld/mobile-ui'
import { fullTime, momentLabel } from '@ld/pixel-pitch-core'
import { useMemo, useState } from 'react'
import { telemetry } from '@/lib/telemetry/telemetry'
import { useGameConfig } from '../../queries/use-game'
import { useMatchReport } from '../../queries/use-reports'
import { visibleReport } from '../../replays/available'
import { ReplayPlayer } from '../../replays/ReplayPlayer'

/**
 * A compact way to watch a result's highlights, for a screen that moves on by itself (the Gauntlet): one button for
 * the moment that mattered. `onOpen` runs first, so the screen can stop moving on while the player watches. Nothing
 * shows until the saved report is there.
 */
export function ResultReplay({ reportId, onOpen }: { reportId: string, onOpen: () => void }) {
  const config = useGameConfig()
  const saved = useMatchReport(reportId)
  const [playing, setPlaying] = useState<readonly ReportMoment[] | null>(null)
  const report = saved.data?.report
  const shown = useMemo(() => (report ? fullTime(visibleReport(report, config), config) : null), [report, config])
  if (!report || !shown?.featured)
    return null
  return (
    <>
      <button
        type="button"
        className="btn btn-outline min-h-12 text-lg"
        onClick={() => {
          onOpen()
          telemetry.track('highlight_played', { from: 'featured' })
          setPlaying(shown.reel.length > 0 ? shown.reel : [shown.featured!])
        }}
      >
        {`Watch: ${momentLabel(report, shown.featured)}`}
      </button>
      <ScreenDialog open={playing !== null} title="Highlights" onClose={() => setPlaying(null)}>
        {playing ? <ReplayPlayer report={report} moments={playing} start={Math.max(0, playing.indexOf(shown.featured))} playAll onClose={() => setPlaying(null)} /> : null}
      </ScreenDialog>
    </>
  )
}
