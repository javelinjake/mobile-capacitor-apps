import type { PageProps } from '@/components/page-props'
import { bigDayDone, bigDayLeft, bigDaySoFar, broughtTo, village } from '@ld/little-fixing-core'
import { BIG_DAY_PAGES } from '@/features/big-days/pages'
import { useCalm } from '@/lib/use-calm'

/** Your part in a big day. Each has a page of its own, and all of them start, stop and are remembered the same way, here. */
export function BigDayPanel({ page: { day, thing }, shown: { save }, style, play }: PageProps<'big-day'>) {
  const isCalm = useCalm()
  const Page = BIG_DAY_PAGES[day]!
  return (
    <Page
      save={save}
      thing={thing}
      brought={broughtTo(save, day)}
      style={style}
      isCalm={isCalm}
      soFar={(how, halfWay) => play.act(before => ({ save: bigDaySoFar(before, day, how, halfWay), says: [] }), true)}
      done={(how, also) => play.act(before => bigDayDone(village, before, day, how, also))}
      leave={() => play.act(before => bigDayLeft(village, before, day))}
    />
  )
}
