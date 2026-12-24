import { BottomSheet } from '@ld/mobile-ui'
import { isMockBuild } from '@/lib/build'
import { allowCounting } from '@/lib/play'
import { useSave } from '@/lib/save/game'
import { analyticsAvailable } from '@/lib/services/telemetry'

/** The first launch is for playing. The second is when it asks. */
const ASK_ON_LAUNCH = 2

/** Asked once, on the second launch: may the game count a few things? Closing it is a no. Settings can change it. */
export function CountingQuestion() {
  const { launches, settings } = useSave()
  const isAsked = (analyticsAvailable || isMockBuild) && launches >= ASK_ON_LAUNCH && settings.shareCounts === null

  return (
    <BottomSheet open={isAsked} title="Can we count a few things?" onClose={() => allowCounting(false)}>
      <p className="text-base leading-snug">
        Which motions get voted through, how long people last, and which front pages get shared. It’s anonymous, it isn’t
        for adverts, and it helps us bin the dull motions.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button type="button" className="btn btn-pale" onClick={() => allowCounting(false)}>No, thanks</button>
        <button type="button" className="btn btn-accent" onClick={() => allowCounting(true)}>Yes, count</button>
      </div>
    </BottomSheet>
  )
}
