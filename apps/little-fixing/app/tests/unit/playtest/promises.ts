import type { AreaId, Month, SkillId, Target } from '@ld/little-fixing-core'
import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { ahead, canGo, canPlay, canRide, canSort, DAY_STARTS, GAMES, hasBeenTo, isDone, isFinished, isForJob, isOver, isTideOut, lyingOn, monthOf, nextToSettle, onTheStep, ownPrinters, rooms, targetOn, underWay, village, villageOf, villages, whatIsNext, whyNot } from '@ld/little-fixing-core'

const EVENING = 17 * 60
const LATE = 21 * 60

/** What A works on from where you stand, once you have stopped and it says so. */
function inFront({ room, save, at, facing, hint }: Shown): Target | null {
  return hint === null ? null : targetOn(rooms[room], save, ahead(at, facing), [])
}

function isAt(shown: Shown, kind: string): boolean {
  const target = inFront(shown)
  return target !== null && 'thing' in target && target.thing.use.kind === kind
}

const isEvening = ({ save: { minute } }: Shown) => minute >= EVENING && minute < LATE
const isFirstThing = ({ save, room }: Shown) => save.minute === DAY_STARTS && room === 'bedroom'
/** The first day of a month, with this place open for anybody who is told that it is. */
function beginsIn(month: Month, ...open: AreaId[]) {
  return (shown: Shown) =>
    isFirstThing(shown) && monthOf(shown.save.day) === month && monthOf(shown.save.day - 1) !== month && open.every(area => canGo(shown.save, area))
}

/** At a printer that could start this very job, with that still to be settled about it. */
function readyFor(skill: SkillId) {
  return (shown: Shown) => {
    const target = inFront(shown)
    if (!target || !('thing' in target) || target.thing.use.kind !== 'printer')
      return false
    const { save } = shown
    const printer = ownPrinters(save)[target.thing.use.slot]
    const job = save.asked.find(id => save.measured.includes(id) && nextToSettle(village, save, id, 'before', printer?.id) === skill)
    const plastic = village.parts.find(({ id }) => id === job)?.plastic
    return Boolean(job && printer && plastic) && !printer!.job && whyNot(village, save, printer!.id, job!, plastic!) === null
  }
}

/**
 * What has to be true of a stored village, or the line about it on the page is a lie. It is read from the rules and from
 * nothing else. The robot plays until it is so and stores that village, and the tests ask again of every one of them.
 */
export const PROMISES: Record<MomentId, (shown: Shown) => boolean> = {
  'tide-line': ({ room, save }) => room === 'tideline' && lyingOn(save, 'tideline').length >= 3 && !isTideOut({ day: save.day - 2 }),
  'last-free-evening': shown => isAt(shown, 'tram-stop') && isEvening(shown) && isDone(village, shown.save, 'tram-lever') && !shown.save.hasTicket,
  'after-the-ticket': shown => isFirstThing(shown) && shown.save.hasTicket && canGo(shown.save, 'harbour') && monthOf(shown.save.day) === 'May',
  'june': beginsIn('June', 'harbour'),
  'parcel': shown => isAt(shown, 'delivery') && onTheStep(shown.save).length > 0,
  'belt': shown => isAt(shown, 'sorting') && canSort(shown.save),
  'july': beginsIn('July', 'allotments'),
  'which-way-up': readyFor('way'),
  'pier-evening': shown => shown.room === 'pier' && isEvening(shown) && GAMES.every(game => canPlay(village, shown.save, game)) && shown.save.cash >= 50,
  'side-quests': ({ save }) => underWay(village, save).length >= 2,
  'august': beginsIn('August', 'pier'),
  'no-hole': readyFor('shape'),
  'railcar': shown => isAt(shown, 'railcar') && villages.some(({ id }) => canRide(shown.save, id)) && !villages.some(({ id }) => hasBeenTo(shown.save, id)),
  'much-rattling': ({ room, save }) => room === 'much-rattling' && save.carrying.filter(({ part }) => villageOf(part)?.id === room).length >= 2 && whatIsNext(save, villages.find(({ id }) => id === room)!).length >= 4,
  'september': beginsIn('September', 'station'),
  'october': beginsIn('October', 'works'),
  'things-that-move': readyFor('gears'),
  'november': beginsIn('November', 'observatory'),
  'last-piece': shown => shown.room === 'lens-room' && shown.save.fitted['lens-gear']?.pieces === 7 && shown.save.carrying.some(isForJob('lens-gear')),
  'after-the-light': shown => isFirstThing(shown) && shown.save.fitted['lens-gear']?.day === shown.save.day - 1 && isDone(village, shown.save, 'lens-gear') && !village.quests.list.every(quest => isOver(shown.save, quest)) && !villages.every(one => isFinished(shown.save, one)),
  'december': beginsIn('December'),
  'january': beginsIn('January'),
  'february': beginsIn('February'),
  'march': beginsIn('March'),
  'april': beginsIn('April'),
}
