import type { ResultAction } from './ResultPanel'
import type { LevelNews } from './star-news'
import type { Race } from '@/lib/race/use-race'

/** Where you go on leaving a track: a level came from the list of them. */
export const wayOut = (kind: Race['kind']) => (kind === 'level' ? { label: 'Levels', path: '/levels' } : { label: 'Home', path: '/' })

/** What the buttons under a result do. The main one is what somebody wants next, and that is nearly always another go. */
export function afterLap({ kind, newDay, news, hasCrew, again, go }: {
  kind: Race['kind']
  /** Today, once the track being driven has closed. */
  newDay: string | null
  /** For a level only. */
  news: LevelNews | null
  hasCrew: boolean
  again: () => void
  go: (path: string, how?: { replace: boolean }) => void
}): { main: ResultAction, others: ResultAction[] } {
  const goAgain = { label: 'Again', onPress: again }
  const { label, path } = wayOut(kind)
  const leave = { label, onPress: () => go(path) }
  if (kind === 'level') {
    const next = news?.next
    if (!next)
      return { main: goAgain, others: [leave] }
    const goOn = { label: 'Next track', onPress: () => go(`/drive/${next.id}`, { replace: true }) }
    return news.isTime ? { main: goOn, others: [goAgain, leave] } : { main: goAgain, others: [goOn, leave] }
  }
  const main = newDay ? { label: 'Drive the new track', onPress: () => go(`/drive/${newDay}`, { replace: true }) } : goAgain
  if (kind === 'past' || newDay)
    return { main, others: [leave, { label: 'Past tracks', onPress: () => go('/past') }] }
  return {
    main,
    others: [
      { label: hasCrew ? 'Send it to the group' : 'Send it to a mate', onPress: () => go('/share') },
      { label: 'Full table', onPress: () => go('/table') },
    ],
  }
}
