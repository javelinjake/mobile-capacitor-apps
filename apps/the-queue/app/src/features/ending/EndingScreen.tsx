import type { Step } from '@ld/the-queue-core'
import { lazy, Suspense } from 'react'
import { isTestBuild } from '@/lib/build'
import { useGame } from '@/lib/game/game'
import { AfterScreen } from './AfterScreen'
import { ClerkScreen } from './ClerkScreen'
import { CreditsScreen } from './CreditsScreen'
import { DarkScreen } from './DarkScreen'
import { FrontScreen } from './FrontScreen'
import { StampScreen } from './StampScreen'

// Not in a release build at all: `isTestBuild` folds to false there, and the import goes with it.
const TestingButton = isTestBuild ? lazy(() => import('@/components/testing/TestingButton')) : null

function ThisStep({ step }: { step: Step }) {
  const ticket = useGame(view => view.save.ticket)
  switch (step) {
    case 'next': return <FrontScreen />
    case 'dark': return <DarkScreen />
    case 'clerk': return <ClerkScreen />
    case 'credits': return <CreditsScreen />
    case 'after': return <AfterScreen />
    default: return ticket ? <StampScreen ticket={ticket} isStamped={step === 'ticket'} /> : null
  }
}

/** The ending, from You're next on, one step at a time. Each step is saved as it starts, so the app opens on it again. */
export function EndingScreen({ step }: { step: Step }) {
  return (
    <>
      <ThisStep step={step} />
      {TestingButton && step !== 'after' ? <Suspense fallback={null}><TestingButton /></Suspense> : null}
    </>
  )
}
