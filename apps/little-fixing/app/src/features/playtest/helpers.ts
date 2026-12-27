import type { PageProps } from '@/components/page-props'
import { bank, BEDTIME, passTime, village } from '@ld/little-fixing-core'

type Play = PageProps['play']

/** The rest of today goes by all at once, and then it is an ordinary night: you wake up at home. */
export function goToTomorrow(play: Pick<Play, 'act' | 'goToBed'>) {
  play.act(before => ({ save: passTime(village, before, BEDTIME - before.minute), says: [] }), true)
  play.goToBed()
}

export const POUNDS = 50

/** Through the ledger like any other money, so that the bedtime page still adds up. */
export function putMoneyIn(play: Pick<Play, 'act'>) {
  play.act(before => ({ save: bank(before, { what: 'bought', name: 'The playtest tin', count: 1, money: POUNDS }), says: [] }), true)
}
