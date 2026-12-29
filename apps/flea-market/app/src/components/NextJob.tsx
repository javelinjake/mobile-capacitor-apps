import type { Job, JobId } from '@ld/flea-market-core'
import { canDoNextJob, inPounds, needsUnlock, nextJob } from '@ld/flea-market-core'
import { useState } from 'react'
import { haptics } from '@/lib/haptics'
import { useSave } from '@/lib/save/game'
import { payForJob } from '@/lib/save/play'
import { playSound } from '@/lib/sounds/sounds'

/** Paying for the next job. The one just paid for is `mending`, so the picture can show it coming in. */
export function useMending(onOpenDoors: () => void) {
  const [mending, setMending] = useState<JobId | null>(null)

  function pay() {
    const job = payForJob()
    if (!job)
      return
    playSound('mended')
    haptics.buzz('success')
    setMending(job.id)
    if (job.id === 'doors')
      onOpenDoors()
  }

  return { mending, pay }
}

/** What the button under a job says, and whether it can be pressed. */
export function useNextJob(): { job: Job, isLocked: boolean, canPay: boolean, short: number } | null {
  const save = useSave()
  const job = nextJob(save)
  return job && { job, isLocked: needsUnlock(save), canPay: canDoNextJob(save), short: Math.max(0, job.cost - save.pot) }
}

/** “£12.50 more to go” */
export const stillToGo = (short: number) => `${inPounds(short)} more to go`
