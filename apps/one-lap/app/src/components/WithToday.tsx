import type { ReactNode } from 'react'
import type { Today, TodayView } from '@/lib/race/use-race'
import { useGoBack } from '@/hooks/use-go-back'
import { useToday } from '@/lib/race/use-race'
import { Waiting } from './Waiting'

/** For the screens that hang off today: they wait for it under their own name. */
export function WithToday({ title, home, children }: { title: string, home?: string, children: (view: Omit<TodayView, 'today'> & { today: Today, onBack: () => void }) => ReactNode }) {
  const view = useToday()
  const onBack = useGoBack(home)
  const { today } = view
  if (!today)
    return <Waiting title={title} onBack={onBack} problem={view.isBehind ? undefined : view.problem} onRetry={view.askAgain} />
  return children({ ...view, today, onBack })
}
