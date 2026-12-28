import type { ReactNode } from 'react'
import { problemWords } from '@/lib/race/refusal'
import { Screen, ScreenActions, ScreenBody, TitleBar } from './Screen'

/** A screen whose track has not come yet, or cannot. It keeps the screen's name and its way back. */
export function Waiting({ title, onBack, problem, onRetry, children }: { title: string, onBack: () => void, problem?: unknown, onRetry?: () => void, children?: ReactNode }) {
  return (
    <Screen onBack={onBack}>
      <TitleBar title={title} onBack={onBack} />
      <ScreenBody className="justify-center">
        {problem
          ? <p role="alert" className="text-center text-lg font-semibold leading-snug">{problemWords(problem)}</p>
          : <p role="status" className="text-center text-lg">Coming</p>}
      </ScreenBody>
      {problem
        ? <ScreenActions>{children ?? <button type="button" className="btn btn-primary btn-go" onClick={onRetry}>Try again</button>}</ScreenActions>
        : null}
    </Screen>
  )
}
