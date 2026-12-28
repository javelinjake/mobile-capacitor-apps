import type { RowId } from '../rules/book'
import type { AreaId, Save, Village } from '../rules/types'
import { THINGS } from '../games/apart'
import { inASentence } from '../places/names'
import { finds, isSandbankOpen } from '../rules/beach'
import { soFarWith } from '../rules/big-day-prints'
import { bigDayIn } from '../rules/big-days'
import { dayName, DAYS_IN_A_YEAR, monthOf } from '../rules/calendar'
import { waitingAtHome } from '../rules/house'
import { areaName, asksToday, canFind, canGo } from '../rules/jobs'
import { canDoAgain } from '../rules/neat'
import { hasHadTheirs, wishers, wishOf } from '../rules/presents'
import { isOver, isUnderWay, questsOffered, stepsDone } from '../rules/quests'
import { hasWritten, sentTo } from '../rules/sending'
import { isAllPutRight, isPutRight, isQuestPutRight, repairsOf } from '../rules/sets'
import { isVillageOpen, villages } from '../rules/villages'
import { bookNext as says } from '../story/book'

/** Where to go for the next of anything in the book. It never names a place you cannot get to, or a day or a person before their time. */

const called = (village: Village, area: AreaId) => area === 'street' ? 'the high street' : inASentence(areaName(village, area))

/** In the notebook, or somebody would ask you for it today, or you can take it on by looking. */
function canGetOn(village: Village, save: Save): (part: string) => boolean {
  const asking = new Set(asksToday(village, save).map(({ id }) => id))
  return part => save.asked.includes(part) || asking.has(part) || canFind(village, save, part) || canDoAgain(village, save, part)
}

function nextRepair(village: Village, save: Save): string {
  const left = village.parts.filter(({ id }) => !isPutRight(village, save, id))
  const ready = left.filter(({ area }) => canGo(save, area)).find(({ id }) => canGetOn(village, save)(id))
  if (ready)
    return says.mend(called(village, ready.area))
  return !save.hasTicket && left.every(({ area }) => !canGo(save, area)) ? says.ticket : says.soon
}

function nextAtHome(village: Village, save: Save): string {
  const left = repairsOf(village, 'home').map(({ id }) => id).filter(id => !isPutRight(village, save, id))
  return waitingAtHome(village, save) !== null || left.some(canGetOn(village, save)) ? says.home : says.homeSoon
}

function nextQuest(village: Village, save: Save): string {
  const [offered] = questsOffered(village, save)
  if (offered)
    return says.asking(offered.who)
  const { list } = village.quests
  if (list.some(quest => isUnderWay(save, quest)))
    return says.underWay
  if (list.some(quest => isOver(save, quest) && !isQuestPutRight(village, save, quest)))
    return says.givenWay
  const months = list.filter(({ id }) => stepsDone(save, id) === 0).map(({ month }) => month)
  // Only once they are all that is left: until then somebody may ask any day.
  return months[0] && months.every(month => month !== undefined) ? says.month(months[0]) : says.quietly
}

function nextVillage(village: Village, save: Save): string {
  const next = villages.find(({ id }) => isVillageOpen(save, id) && !isAllPutRight(village, save, id))
  return next ? says.railcar(next.name) : says.moreTrack
}

function nextDrawing(save: Save): string {
  return THINGS.some(({ id }) => !save.apart.done.includes(id)) ? says.kerb : says.drawings
}

function nextFindOf(save: Save): string {
  if (finds.some(({ id, on }) => on === 'tideline' && !save.finds[id]))
    return says.tide
  return isSandbankOpen(save) ? says.sandbank : says.sandbankLater
}

/** The next one to come round that you have never been to, today’s among them. */
function nextBigDay(save: Save): string {
  const days = Array.from({ length: DAYS_IN_A_YEAR }, (_, ahead) => save.day + ahead)
  const day = days.find((one) => {
    const big = bigDayIn(save, one)
    return big !== null && soFarWith(save, big.id).year === 0
  }) ?? save.day
  return says.bigDay(dayName(day), monthOf(day))
}

const NEXT: Record<RowId, (village: Village, save: Save) => string> = {
  'repairs': nextRepair,
  'neat': (village, save) => village.parts.some(({ id }) => canDoAgain(village, save, id)) ? says.again : says.neat,
  'house': nextAtHome,
  'quests': nextQuest,
  'villages': nextVillage,
  'presents': (village, save) => wishers(village).some(who => !hasHadTheirs(save, who) && save.designs.includes(wishOf(village, who)!.design)) ? says.give : says.draw,
  'designs': (_, save) => nextDrawing(save),
  'finds': (_, save) => nextFindOf(save),
  'ducks': () => says.ducks,
  'big-days': (_, save) => nextBigDay(save),
  'postcards': () => says.post,
  'printers': (_, save) => hasWritten(save).some(({ id }) => sentTo(save, id).length === 0) ? says.printers : says.printersLater,
  'plans': () => says.plans,
  'small-things': () => says.smallThings,
  'chapters': () => says.story,
}

/** Asked for a line that is not full yet. */
export const whereNext = (village: Village, save: Save, id: RowId): string => NEXT[id](village, save)
