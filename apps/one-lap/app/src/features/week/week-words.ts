import type { WeekResponse } from '@ld/one-lap-core'
import { listNames, numberWords, startWithCapital } from '@/lib/words'

const ORDINALS = ['first', 'second', 'third']

/** `Seven people, so first place gets seven points, second six, and so on.` */
export function rulesWords(members: number): string {
  if (members < 2)
    return 'Just you so far. Points start when there’s somebody to beat.'
  if (members === 2)
    return 'Two of you, so first place gets two points and second gets one.'
  return `${startWithCapital(numberWords(members))} people, so first place gets ${numberWords(members)} points, ${ORDINALS[1]} ${numberWords(members - 1)}, and so on.`
}

/** Who won last week and what they get for it. */
export function lastWeekWords(last: WeekResponse['last'], nameOf: (id: string) => string, me: string): string | null {
  if (!last || last.winners.length === 0)
    return null
  if (last.winners.length > 1)
    return `${listNames(last.winners.map(id => nameOf(id)))} drew. ${last.winners.length === 2 ? 'Both' : 'All'} have the gold wing until Sunday.`
  const [winner] = last.winners as [string]
  const by = last.by === 1 ? 'a point' : `${numberWords(last.by)} points`
  return winner === me
    ? `You won by ${by}. The gold wing’s on your car until Sunday.`
    : `${nameOf(winner)} won by ${by}, and has the gold wing until Sunday.`
}
