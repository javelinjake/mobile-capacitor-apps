import type { AreaId, BookShell, Month, PlasticId, Save, SkillId, SmallThing, Target } from '@ld/little-fixing-core'
import type { MomentId } from '@/features/playtest/moments'
import type { Shown } from '@/game/shown'
import { ahead, bigDayOn, bigDayToDo, BOAT_IN, book, bookShells, boxesToLay, canGo, canPlay, canRide, canSend, canSort, DAY_STARTS, doorOn, EVERYTHING, farPlaces, findPlan, FOR_THE_SKERRY, GAMES, goesRound, halfDone, hasBeenTo, hasMetMerrin, hasStrap, howFull, howItSuits, isAllPutRight, isBookOut, isDone, isEverybodyAtTheGate, isForJob, isMerrinHere, isMorwennaDriving, isOver, isPartyOn, isPutRight, isStandingStill, isTideOut, kerb, landsProperly, lyingOn, messageWaiting, moneyToFind, monthOf, nextToSettle, onTheStep, openPitch, ownPrinters, partsOf, PARTY, plasticToFinish, printsInYourBag, printsToFind, properlyDark, puzzlesDone, readyFor, rooms, smallThingToday, stageOfPlan, talkLabel, tallyOfPlans, targetOn, toGive, underWay, unread, village, villageOf, villages, waitingAtHome, whatIsNext, whereIs, whoIsIn, whyNot, wishers } from '@ld/little-fixing-core'
import { mostWanted, toPrint } from '@/features/making/wanted'

const EVENING = 17 * 60
const LATE = 21 * 60
const A_PLATEFUL = 4

/** What A works on from where you stand, once you have stopped and it says so. */
function inFront({ room, save, at, facing, hint }: Shown): Target | null {
  return hint === null ? null : targetOn(rooms[room], save, ahead(at, facing), [])
}

function isAtThing(shown: Shown, id: string): boolean {
  const target = inFront(shown)
  return target !== null && 'thing' in target && target.thing.id === id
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

/** At a printer that could start this very job, with that still to be settled about it. It is the one the page opens on. */
function readyToSettle(skill: SkillId) {
  return (shown: Shown) => {
    const target = inFront(shown)
    if (!target || !('thing' in target) || target.thing.use.kind !== 'printer')
      return false
    const { save } = shown
    const printer = ownPrinters(save)[target.thing.use.slot]
    if (!printer || printer.job)
      return false
    const at = { printer: printer.id }
    const first = mostWanted(village, save, at, toPrint(village, save, at))
    if (first?.for !== 'job' || nextToSettle(village, save, first.item, 'before', printer.id) !== skill)
      return false
    const plastic = village.parts.find(({ id }) => id === first.item)?.plastic
    return plastic !== undefined && whyNot(village, save, printer.id, first.item, plastic) === null
  }
}

/** At a printer with nothing on it, and nothing more wanted than a box with a plateful in it that there is the plastic for. */
function readyToPack(shown: Shown): boolean {
  const target = inFront(shown)
  const { save } = shown
  return target !== null && 'thing' in target && target.thing.use.kind === 'printer' && ownPrinters(save)[target.thing.use.slot]?.job === null
    && !save.asked.some(id => save.measured.includes(id)) && save.plates.length === 0
    && boxesToLay(save).some(box => box.pieces.length >= A_PLATEFUL && save.spools[box.plastic] >= plasticToFinish(village, save, box))
}

const CREAK = partsOf(villages.find(({ id }) => id === 'nether-creak')!)
const WOBBLING = partsOf(villages.find(({ id }) => id === 'great-wobbling')!)
const isInOrDone = (save: Save) => (part: string) => save.fitted[part] !== undefined || save.measured.includes(part)
const carries = ({ save }: Shown, part: string) => save.carrying.some(isForJob(part))
/** Osk is where the ferry goes from. */
export function isOnTheStage({ save }: Shown): boolean {
  const osk = whereIs(village, save, 'Osk', 'nether-creak')
  const { stage } = rooms['nether-creak'].spots
  return osk?.room === 'nether-creak' && osk.at.x === stage!.at.x && osk.at.y === stage!.at.y
}

/** Two that everybody has. */
export const TWO_SPOOLS: PlasticId[] = ['PLA', 'PETG']
const isInJanuary = ({ save, line, page }: Shown, kind: SmallThing['kind']) => monthOf(save.day) === 'January' && smallThingToday(save)?.kind === kind && line === null && page === null

/** On the day and while it is on, with none of it done yet, facing the first thing that starts it that there is a way to. */
function readyForTheDay(id: string) {
  return (shown: Shown) => {
    const now = bigDayToDo(shown.save)
    const first = now?.setUp.things.find(({ room, starts }) => starts && canGo(shown.save, rooms[room].area))
    return now?.big.id === id && !halfDone(shown.save, id) && first?.room === shown.room && isAtThing(shown, `${id}-${first.id}`)
  }
}

/** Facing something of your own that has gone wrong, that you have heard go and not looked into. */
function atSomethingBroken(shown: Shown): boolean {
  const target = inFront(shown)
  return target !== null && 'thing' in target && target.thing.use.kind === 'part' && target.thing.use.part === waitingAtHome(village, shown.save)
}

/** A thing or two short of the first plastic out of the book. */
function nearlyAQuarter({ save, line, page, isRiding }: Shown): boolean {
  const [{ at, isYours }] = bookShells(village, save) as [BookShell]
  return isBookOut(save) && line === null && page === null && !isRiding && !isYours && at - book(village, save).done <= 2
}

/** They are here, Bex has not shown you round yet, and you are facing somebody you have not said hello to. */
function atTheParty({ save, room, at, facing, hint }: Shown): boolean {
  const { x, y } = ahead(at, facing)
  const who = whoIsIn(village, save, room).find(one => one.at.x === x && one.at.y === y)?.who
  return isPartyOn(save) && !save.seen.includes(PARTY) && rooms[room].area === 'home' && hint !== null && who !== undefined && !save.seen.includes(`party-${who}`)
}

/** How many things there are to put on a table, of whatever kinds. */
export const toSell = ({ stock }: Save) => Object.values(stock).reduce((sum: number, count) => sum + (count ?? 0), 0)

/**
 * What has to be true of a stored village, or the line about it on the page is a lie. It is read from the rules and from
 * nothing else. The robot plays until it is so and stores that village, and the tests ask again of every one of them.
 */
export const PROMISES: Record<MomentId, (shown: Shown) => boolean> = {
  'tide-line': ({ room, save }) => room === 'tideline' && lyingOn(save, 'tideline').length >= 3 && !isTideOut({ day: save.day - 2 }),
  'box': readyToPack,
  'notice-board': shown => isAt(shown, 'board') && shown.save.cards.some(card => readyFor(shown.save, card) >= card.count),
  'pats-step': shown => shown.room === 'street' && isAt(shown, 'stall') && openPitch(shown.save) !== null && toSell(shown.save) >= 2,
  'a-present': ({ save, room, line, page }) => line === null && page === null && wishers(village).some(who => toGive(village, save, who) !== null && howItSuits(village, who, save.giving.underArm!) === 'love' && whereIs(village, save, who)?.room === room),
  'last-free-evening': shown => isAt(shown, 'tram-stop') && isEvening(shown) && isDone(village, shown.save, 'tram-lever') && !shown.save.hasTicket,
  'after-the-ticket': shown => isFirstThing(shown) && shown.save.hasTicket && canGo(shown.save, 'harbour') && monthOf(shown.save.day) === 'May',
  'june': beginsIn('June', 'harbour'),
  'parcel': shown => isAt(shown, 'delivery') && onTheStep(shown.save).length > 0,
  'belt': shown => isAt(shown, 'sorting') && canSort(shown.save),
  'july': beginsIn('July', 'allotments'),
  'which-way-up': readyToSettle('way'),
  'pier-evening': shown => isAtThing(shown, 'hook-a-duck-rings') && isEvening(shown) && GAMES.every(game => canPlay(village, shown.save, game)) && shown.save.cash >= 50,
  'side-quests': ({ save }) => underWay(village, save).length >= 2,
  'august': beginsIn('August', 'pier'),
  'no-hole': readyToSettle('shape'),
  'railcar': shown => isAt(shown, 'railcar') && villages.some(({ id }) => canRide(shown.save, id)) && !villages.some(({ id }) => hasBeenTo(shown.save, id)),
  'much-rattling': ({ room, save }) => room === 'much-rattling' && save.carrying.filter(({ part }) => villageOf(part)?.id === room).length >= 1 && whatIsNext(save, villages.find(({ id }) => id === room)!).length >= 3,
  'september': beginsIn('September', 'station'),
  'october': beginsIn('October', 'works'),
  'things-that-move': readyToSettle('gears'),
  'nether-creak': ({ room, save, at }) => room === 'nether-creak' && at.x <= 8 && save.minute < 12 * 60 && hasBeenTo(save, room) && !CREAK.some(isInOrDone(save)) && whatIsNext(save, villages.find(({ id }) => id === room)!).length === 3,
  'ferry': shown => isAt(shown, 'ferry') && goesRound(shown.save) && !landsProperly(shown.save) && isOnTheStage(shown) && carries(shown, 'oar-collar'),
  'flag': shown => isAtThing(shown, 'flag-clips') && carries(shown, 'flag-clips') && !landsProperly(shown.save),
  'mill-wheel': shown => isAtThing(shown, 'mill-wheel') && carries(shown, 'mill-wheel') && CREAK.every(part => part === 'mill-wheel' || isPutRight(village, shown.save, part)),
  'great-wobbling': ({ room, save, at }) => room === 'great-wobbling' && at.x <= 8 && save.minute < 12 * 60 && hasBeenTo(save, room) && !WOBBLING.some(isInOrDone(save)) && whatIsNext(save, villages.find(({ id }) => id === room)!).length === 3,
  'cable-car': ({ room, save, at, facing }) => doorOn(rooms[room], save, ahead(at, facing))?.rides === 'up' && !hasStrap(save) && isMorwennaDriving(village, save) && !save.seen.includes('about-the-top'),
  'wobbling-last': (shown) => {
    const left = WOBBLING.filter(part => !isPutRight(village, shown.save, part))
    return left.length === 1 && isAtThing(shown, left[0]!) && carries(shown, left[0]!) && !isStandingStill(shown.save)
  },
  'november': beginsIn('November', 'observatory'),
  'last-piece': shown => shown.room === 'lens-room' && shown.save.fitted['lens-gear']?.pieces === 7 && shown.save.carrying.some(isForJob('lens-gear')),
  'after-the-light': shown => isFirstThing(shown) && shown.save.fitted['lens-gear']?.day === shown.save.day - 1 && isDone(village, shown.save, 'lens-gear') && !village.quests.list.every(quest => isOver(shown.save, quest)) && !villages.every(({ id }) => isAllPutRight(village, shown.save, id)),
  'plans-board': shown => isAt(shown, 'plans') && Object.keys(shown.save.plans).length === 0 && shown.save.fitted['lens-gear']?.day === shown.save.day - 1,
  'pats-map': shown => isAtThing(shown, 'far-map') && shown.save.sent.length === 0 && farPlaces.some(({ id }) => canSend(village, shown.save, id, TWO_SPOOLS)),
  'they-wrote': shown => isFirstThing(shown) && unread(shown.save).some(({ id }) => id.startsWith('print:')),
  'one-line': shown => isInJanuary(shown, 'line') && isAtThing(shown, shown.save.small.id!),
  'an-evening': shown => isInJanuary(shown, 'evening') && smallThingToday(shown.save)!.who === 'Len' && shown.hint !== null && talkLabel(village, shown.save, 'Len') === shown.hint,
  'a-rattle': shown => isInJanuary(shown, 'rattle') && shown.room === 'post-office' && shown.save.small.id === 'rattle-post',
  'biscuits': shown => isAtThing(shown, 'biscuit-trolley') && carries(shown, 'biscuit-cutter'),
  'half-a-slide': shown => isAtThing(shown, 'plan-slide') && stageOfPlan(shown.save, 'slide') === 'half' && moneyToFind(shown.save, findPlan('slide')) === 0 && printsInYourBag(shown.save, findPlan('slide')) === printsToFind(shown.save, findPlan('slide')),
  'all-the-plans': shown => isFirstThing(shown) && tallyOfPlans(shown.save).done === tallyOfPlans(shown.save).of,
  'december': beginsIn('December'),
  'january': beginsIn('January'),
  'letter': shown => isFirstThing(shown) && monthOf(shown.save.day) === 'January' && unread(shown.save).some(({ id }) => id.startsWith('chapter:')),
  'puzzle': shown => isAtThing(shown, 'puzzle-tin') && puzzlesDone(shown.save) === 0,
  'from-away': shown => isFirstThing(shown) && unread(shown.save).some(({ id }) => id.startsWith('away:')),
  'postcard': shown => isFirstThing(shown) && unread(shown.save).some(({ id }) => id.startsWith('postcard:')),
  'february': beginsIn('February'),
  'other-light': shown => isAtThing(shown, 'other-light') && messageWaiting(shown.save) !== null && shown.save.minute >= properlyDark(shown.save.day),
  'march': beginsIn('March'),
  'boat': shown => isFirstThing(shown) && shown.save.seen.includes(BOAT_IN) && !hasMetMerrin(shown.save) && shown.save.carrying.some(isForJob(FOR_THE_SKERRY)),
  'april': beginsIn('April'),
  'friday': shown => isFirstThing(shown) && hasMetMerrin(shown.save) && isMerrinHere(shown.save),
  'nearly-a-quarter': nearlyAQuarter,
  'all-of-it': shown => isFirstThing(shown) && howFull(village, shown.save) === 'full' && isEverybodyAtTheGate(shown.save) && !shown.save.seen.includes(EVERYTHING),
  'more-now': shown => isFirstThing(shown) && howFull(village, shown.save) === 'more-now' && bookShells(village, shown.save).every(({ isYours }) => isYours),
  'mending-morning': readyForTheDay('mending-morning'),
  'long-table': readyForTheDay('long-table'),
  'fete': readyForTheDay('fete'),
  'regatta': readyForTheDay('regatta'),
  'marrow-show': readyForTheDay('marrow-show'),
  'lantern-walk': readyForTheDay('lantern-walk'),
  'bonfire-night': shown => readyForTheDay('bonfire-night')(shown) && bigDayOn(shown.save.day)?.id === 'bonfire-night',
  'bonfire-put-off': shown => readyForTheDay('bonfire-night')(shown) && bigDayOn(shown.save.day - 1)?.id === 'bonfire-night' && shown.save.fitted['lens-gear']?.day === shown.save.day - 1,
  'longest-night': readyForTheDay('longest-night'),
  'christmas-dinner': readyForTheDay('christmas-dinner'),
  'waking-the-trees': readyForTheDay('waking-the-trees'),
  'pancake-race': readyForTheDay('pancake-race'),
  'clocks-forward': readyForTheDay('clocks-forward'),
  'egg-hunt': readyForTheDay('egg-hunt'),
  'home-job': atSomethingBroken,
  'housewarming': atTheParty,
  'kerb': shown => isAt(shown, 'kerb') && kerb.onTheKerb(shown.save) !== null,
  'workbench': shown => isAt(shown, 'workbench') && kerb.onTheBench(kerb.putDown(shown.save)).length > 0,
}
