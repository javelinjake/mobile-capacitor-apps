import { QueryClientProvider } from '@tanstack/react-query'
import { trialQueries } from '@/lib/trial/table'
import { TrialGoScreen } from './TrialGoScreen'
import { TrialScreen } from './TrialScreen'

export function TrialArea() {
  return <QueryClientProvider client={trialQueries}><TrialScreen /></QueryClientProvider>
}

export function TrialGoArea() {
  return <QueryClientProvider client={trialQueries}><TrialGoScreen /></QueryClientProvider>
}
