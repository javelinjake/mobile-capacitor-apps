import type { GearId, Laying, PlaceId, PlasticId, Printer, RoomId, Save, Slip, Tile, Who } from '@ld/little-fixing-core'
import type { Hand } from './hand'
import type { AppPage } from '@/game/pages'
import type { Halt } from '@/game/ride'
import type { Session } from '@/game/session'
import { askedDev, boxesToLay, canFind, canOrder, canRide, decodeSave, doorTowards, everyBox, everyPart, fillForMe, find, findQuest, gearBought, guide, haltFor, isDone, isForJob, isLastTramWaiting, letterRead, lightAnswered, measured, messageWaiting, messageWords, nextPlateFor, onTheStep, OPENS_WITH, orderPlaced, ownPrinters, placeBought, planBoxes, plasticsByVan, platesLaid, plateStarted, printJob, putInWindow, putOnShelf, questAnswered, questLeft, questTaken, RAILCAR_HOME, ROOM_OF, rooms, shelfChoices, shelfHolds, sleepsInUntil, spareTaken, spoolBought, stallClosed, stallDay, standOf, stepOf, stillToPrint, thingOf, ticketBought, unread, uses, village, villages, whatIsNext, whereIs, whyNot, whyNotGear, whyNotOrder, whyNotPlace, whyNotPlate, whyNotSpool, windowChoices, windowHolds } from '@ld/little-fixing-core'
import { expect } from 'vitest'
import { createBeachcomber, sortTen } from './beachcomber'
import { playTheBigDay, printForTheDay } from './big-day-hands'
import { createHand } from './hand'
import { createPierHand } from './pier-hand'
import { createPlanner, seeToPlans } from './planner'
import { apartErrand, takeToBits } from './take-to-bits'

const FRAME = 1 / 20
/** The last thing the story does, the morning after the light comes back. */
const THE_END = 'the-bolt'
const IN_BED_BY = 23 * 60
/** Down the line, an hour is wanted for getting back. Later than this at home, a trip is for tomorrow. */
const ON_THE_WAY_HOME_BY = 21 * 60
const NO_TRIPS_AFTER = 16 * 60
const PLACES: PlaceId[] = ['garage', 'shop', 'works-1', 'works-2', 'works-3']
/** Where each bigger place is bought: the way in, or the chain across a bay. */
const FOR_SALE: Partial<Record<PlaceId, { room: RoomId, to?: RoomId, thing?: string }>> = {
  'garage': { room: 'garden', to: 'garage' },
  'shop': { room: 'street', to: 'shop' },
  'works-1': { room: 'works', thing: 'bay-1' },
  'works-2': { room: 'works', thing: 'bay-2' },
  'works-3': { room: 'works', thing: 'bay-3' },
}

/**
 * Plays the whole game through the same few things a person has: tapping, A, and what is on a page. It knows no more
 * than `guide` would tell it, and buys what the pages say is missing. One that `looksIntoThings` goes up to anything broken
 * it can get to first, without waiting for anybody to ask. One that `goesDownTheLine` gets on the railcar when there is
 * something to do at the other end, and gets back on it when there is not. Its `hand` is how good it is at the bench.
 * One that `ordersByVan` sends for its filament and waits for the morning, and only goes to a counter for what it cannot
 * pay the van for. One that `goesToTheBeach` does, some mornings, before anything else. One that `takesThingsApart` never
 * misses a kerb day, or anything in the skip. It says "Not now" to every side quest, unless it is given an `answer`: then it
 * does all of them, and always gives the first of the two answers, or the second. It goes to every big day it can get to, and
 * plays it as well as its hand is good.
 */
export interface RobotOptions {
  looksIntoThings?: boolean
  goesDownTheLine?: boolean
  hand?: Hand
  ordersByVan?: boolean
  takesThingsApart?: boolean
  answer?: 0 | 1
  goesToTheBeach?: boolean
  buildsPlans?: boolean
}

export function createRobot(session: Session, { looksIntoThings = false, goesDownTheLine = false, hand = 'neat', ordersByVan = false, goesToTheBeach = false, takesThingsApart = false, buildsPlans = false, answer }: RobotOptions = {}) {
  const shown = () => session.getShown()
  const save = (): Save => shown().save
  const bench = createHand(session, hand)
  const pier = createPierHand(session)
  /** What a page said was missing. */
  let list: (PlasticId | GearId)[] = []
  const visited = new Set<RoomId>()
  const diary: string[] = []

  /** Lets time go by until this is true, or for so many seconds. */
  function until(done: () => boolean, seconds: number) {
    for (let frame = 0; frame < seconds / FRAME && !done(); frame++) {
      session.tick(FRAME)
      visited.add(shown().room)
    }
    return done()
  }
  const isStill = () => session.dark === 0 && !session.walker.isMoving && !session.walker.isFollowing && !session.crossing.isOn

  /** Hears everybody out, and does whatever a page is there for. */
  function deal() {
    for (let turn = 0; turn < 200; turn++) {
      until(() => shown().line !== null || shown().page !== null, 0.9)
      // Nobody listens while the screen is dark.
      session.tick(FRAME)
      const { line, page } = shown()
      if (line)
        session.pressA()
      else if (page)
        fillIn(page)
      else
        return
    }
    throw new Error(`Nobody stops talking: ${shown().line?.words}`)
  }

  function fillIn(page: AppPage) {
    switch (page.kind) {
      case 'title': return session.begin()
      case 'measure': {
        session.act(before => measured(before, page.part))
        talkOver()
        return bench.settleAt('measuring', page.part)
      }
      case 'printer': return print(page.printer)
      case 'ticket': return session.act(ticketBought)
      case 'place': return session.act(before => placeBought(village, before, page.place))
      case 'counter': return shop()
      case 'ordering': return session.act(before => orderPlaced(village, before, slipFor(before)))
      // It has no head for haggling, so whoever minds the stall sells what is on it.
      case 'stall': {
        session.act(before => stallClosed(village, before, stallDay(village, before), []))
        return session.closePage()
      }
      case 'bedtime': return session.goToBed(sleepsInUntil(village, save()) ? 'slept-in' : 'slept')
      case 'quest': return sideQuest(page.quest)
      case 'big-day': return playTheBigDay(session, page.day, hand, page.thing)
      case 'pond': return pier.hookADuck()
      case 'claw': return pier.dropTheClaw()
      case 'apart': return takeToBits(session, page.thing)
      case 'tram': return ride(shown().room === 'street' ? 'harbour' : 'street')
      case 'railcar': return rideTheRailcar()
      case 'sorting': return sortTen(session)
      case 'plans': return seeToPlans(session, page.plan)
      case 'letters': {
        const [letter] = unread(save())
        return letter ? session.act(before => letterRead(before, letter.id)) : session.closePage()
      }
      // It never works out a letter for itself. Dev is delighted.
      case 'light': {
        const { id, words } = messageWaiting(save())!
        session.act(before => askedDev(before, words), true)
        return session.act(before => lightAnswered(village, before, id, messageWords[id].answers[0].words))
      }
      case 'home-shelf': return session.act(before => ({ save: shelfChoices(village, before).slice(0, shelfHolds(before)).reduce((now, key, place) => putOnShelf(village, now, place, key), before), says: [] }))
      case 'pats-window': return session.act(before => ({ save: windowChoices(village, before).slice(0, windowHolds(before)).reduce((now, key, place) => putInWindow(village, now, place, key), before), says: [] }))
      default: return session.closePage()
    }
  }

  /** Somebody would like a hand, or would like to know what you think. */
  function sideQuest(id: string) {
    const quest = findQuest(village, id)!
    if (answer === undefined)
      return session.act(before => questLeft(village, before, id))
    if (stepOf(save(), quest)?.kind === 'choose')
      return session.act(before => questAnswered(village, before, id, quest.answers![answer]))
    session.act(before => questTaken(village, before, id))
  }

  /** To the next stop, and off again when it gets there. */
  function ride(to: 'street' | 'harbour') {
    session.catchTram(to)
    until(() => shown().line !== null || shown().room === to, 12)
  }

  /** Where the railcar is wanted for. Home, from anywhere else, and otherwise wherever there is something to mend. */
  let bound: Halt | null = null
  function rideTheRailcar() {
    const isAway = shown().room !== RAILCAR_HOME
    const to = bound ?? (isAway ? RAILCAR_HOME : villages.find(one => canRide(save(), one.id) && whatIsNext(save(), one).length > 0)?.id)
    if (!to)
      return session.closePage()
    session.catchRailcar(to)
    until(() => shown().line !== null || shown().room === to, 14)
  }

  /** The right plastic, or any at all when you have none of it and cannot buy more. It will crack one day, and still pays. */
  function plasticFor(now: Save, id: string): PlasticId {
    const right = find(village, id).plastic
    if (now.spools[right] >= uses(find(village, id)) || whyNotSpool(village, now, right) !== 'money')
      return right
    return village.plastics.find(plastic => now.spools[plastic.id] >= uses(find(village, id)))?.id ?? right
  }

  /** What “Fill it for me” makes of each box that is still to lay out, on this printer. Good enough to know whether there is anything to do. */
  const platesFor = (now: Save, { kind }: Printer): Laying[][] => [...boxesToLay(now), ...planBoxes(now)].map(box => fillForMe(village, now, box, kind === 'large' ? 'large' : 'small'))
  /** The first box it could make a start on. */
  const canLay = (now: Save, printer: Printer) => platesFor(now, printer).find(([first]) => first && !whyNotPlate(village, now, printer.id, first))

  /** Goes to the page and lays it out as well as it can. A plate there is not the plastic for goes last, or it is filled the lazy way. */
  function layOut(printer: Printer, lazily: Laying[]) {
    const box = everyBox(save()).find(({ id }) => id === lazily[0]!.things[0]!.for)!
    const plates = bench.layOut(box, printer.kind === 'large' ? 'large' : 'small')
    const could = plates.find(plate => !whyNotPlate(village, save(), printer.id, plate))
    session.act(from => platesLaid(village, from, could ? [could, ...plates.filter(plate => plate !== could)] : lazily, printer.id))
  }

  /** Jobs first, then anything there is to make for a big day, then whatever is laid out, then boxes. */
  function print(printer: string) {
    const before = save()
    for (const id of before.asked.filter(job => before.measured.includes(job) && stillToPrint(village, before, job) > 0)) {
      const plastic = plasticFor(before, id)
      const reason = whyNot(village, before, printer, id, plastic)
      if (!reason) {
        bench.settleAt('before', id, printer)
        return bench.layFirst(printer, id, plastic) || session.act(from => printJob(village, from, printer, id, plastic))
      }
    }
    if (printForTheDay(session, printer))
      return
    const plate = nextPlateFor(village, before, printer)
    if (plate)
      return session.act(from => plateStarted(village, from, printer, plate.id))
    const here = before.printers.find(({ id }) => id === printer)!
    const plates = canLay(before, here)
    if (plates)
      return layOut(here, plates)
    session.closePage()
  }

  function shop() {
    for (const wanted of [...new Set(list)]) {
      const isPlastic = village.plastics.some(({ id }) => id === wanted)
      const before = save()
      session.act(from => isPlastic ? spoolBought(village, from, wanted as PlasticId) : gearBought(village, from, wanted as GearId), true)
      if (save() !== before)
        list = list.filter(item => item !== wanted)
      talkOver()
    }
    session.act(from => spareTaken(village, from), true)
    talkOver()
    if (shown().page)
      session.closePage()
  }
  function talkOver() {
    while (shown().line)
      session.pressA()
  }

  /** What is wanted, and not coming already or sitting on the step. */
  const toSendFor = (now: Save): PlasticId[] => ordersByVan && canOrder(now)
    ? plasticsByVan(village, now).map(({ id }) => id).filter(id => list.includes(id) && !now.deliveries.some(({ spools }) => spools[id]))
    : []
  /** Threes, going round what is wanted until there are enough. */
  function slipFor(now: Save): Slip {
    const wanted = toSendFor(now)
    const count = Math.ceil(wanted.length / 3) * 3
    const spools: Slip['spools'] = {}
    for (let spool = 0; spool < count; spool++) {
      const id = wanted[spool % wanted.length]!
      spools[id] = (spools[id] ?? 0) + 1
    }
    return { spools, finishes: {} }
  }
  /** Fills in a slip, from wherever it is standing. False when there is nothing to send for, or no money to send with it. */
  function sendForIt(): boolean {
    const now = save()
    if (toSendFor(now).length === 0 || whyNotOrder(village, now, slipFor(now)))
      return false
    session.open({ kind: 'ordering' })
    deal()
    if (save().deliveries.length === now.deliveries.length)
      throw new Error('Filled in a slip, and nothing is on its way')
    return true
  }

  const around = () => session.actors.map(({ who, at }) => `${who} on ${at.x},${at.y}`).join(', ')

  /** Taps something, and waits to get there. */
  function tap(tile: Tile) {
    session.tap(tile)
    until(() => shown().line !== null || shown().page !== null || isStill(), 30)
  }

  const isOnThisSide = (room: RoomId) => haltFor(room) === haltFor(shown().room)

  /** An hour away. Whatever Arthur has to say is said on the way. */
  function crossOver(room: RoomId) {
    bound = haltFor(room) as Halt
    diary.push(`${save().day} ${Math.floor(save().minute / 60)}h ${shown().room}: the railcar to ${bound}`)
    goToThing(haltFor(shown().room), 'railcar')
    deal()
    until(() => shown().room === bound, 30)
    deal()
    bound = null
    if (!isOnThisSide(room))
      throw new Error(`The railcar did not go to ${haltFor(room)}`)
  }

  function goTo(room: RoomId) {
    if (!isOnThisSide(room))
      crossOver(room)
    for (let doors = 0; doors < 30 && shown().room !== room; doors++) {
      const from = shown().room
      const door = doorTowards(save(), from, room)
      if (!door)
        throw new Error(`No way from ${from} to ${room}`)
      for (let tries = 0; tries < 8 && shown().room === from; tries++) {
        tap(door.at[0]!)
        until(() => session.dark === 0, 2)
        deal()
      }
      if (shown().room === from)
        throw new Error(`Cannot get out of ${from} to ${door.to.room}: at ${shown().at.x},${shown().at.y}, ${around()}`)
    }
  }
  /** A tile of it with nobody's feet or head in the way, as you would tap it yourself. */
  function clearOf(tiles: readonly Tile[]): Tile {
    const isCovered = ({ x, y }: Tile) => session.actors.some(({ at }) => at.x === x && (at.y === y || at.y === y + 1))
    return tiles.find(tile => !isCovered(tile)) ?? tiles[0]!
  }

  function goToThing(room: RoomId, id: string) {
    goTo(room)
    const thing = rooms[room].things.find(candidate => candidate.id === id)!
    tap(clearOf([...thing.at, ...thing.tap ?? []]))
    until(() => shown().line !== null || shown().page !== null, 1)
  }

  const beachcomber = createBeachcomber(session, { goTo, goToThing, deal })
  const planner = createPlanner(session, { goToThing, deal })

  function goToDoor(room: RoomId, to: RoomId) {
    goTo(room)
    tap(rooms[room].doors.find(door => door.to.room === to)!.at[0]!)
  }

  function goToPerson(who: Who) {
    for (let tries = 0; tries < 6; tries++) {
      const where = whereIs(village, save(), who)
      if (!where)
        return
      goTo(where.room)
      const them = session.actors.find(actor => actor.who === who)
      if (!them) {
        until(() => session.actors.some(actor => actor.who === who), 20)
        continue
      }
      tap(them.at)
      if (shown().line || shown().page)
        return
    }
    throw new Error(`Cannot get to ${who} in ${shown().room} from ${shown().at.x},${shown().at.y}: ${around()}`)
  }

  function goToBed() {
    goToThing('bedroom', 'bed')
    deal()
  }

  const sellerOf = (item: PlasticId | GearId) => village.plastics.find(({ id }) => id === item)?.soldBy ?? village.gear.find(({ id }) => id === item)!.soldBy

  /** Something on the list you have the money for, and where to buy it. */
  function errand(): (() => void) | null {
    const now = save()
    const place = PLACES.find(id => whyNotPlace(village, now, id) === null)
    if (place && FOR_SALE[place]) {
      const { room, to, thing } = FOR_SALE[place]
      return () => {
        if (thing)
          return goToThing(room, thing)
        goToDoor(room, to!)
      }
    }
    const item = list.find(wanted => village.plastics.some(({ id }) => id === wanted) ? !whyNotSpool(village, now, wanted as PlasticId) : !whyNotGear(village, now, wanted as GearId))
    if (item)
      return () => goToThing(sellerOf(item) === 'Dov' ? 'chandlery' : 'post-office', 'counter')
    return null
  }

  /** The printers that could start something now, by where they stand. */
  const usefulPrinters = (now: Save) => ownPrinters(now).flatMap((one, index) => {
    const { id: printer, job } = one
    const isForAJob = now.asked.some(id => stillToPrint(village, now, id) > 0 && !whyNot(village, now, printer, id, plasticFor(now, id)))
    return !job && (isForAJob || nextPlateFor(village, now, printer) || canLay(now, one)) ? [standOf(now, index)] : []
  })
  const workshopOf = (now: Save): RoomId => now.place === 'box-room' ? 'bedroom' : now.place.startsWith('works') ? 'works' : now.place as RoomId
  /** One thing, from wherever you are to having done it. */
  function doSomething() {
    deal()
    // Whoever was talking on the tram has finished: sit and look out of the window until it stops.
    const isRiding = () => shown().room === 'tram' || shown().room === 'railcar'
    if (isRiding())
      until(() => !isRiding(), 30)
    const now = save()
    // However late it is, nobody goes to bed with the last tram waiting for them.
    if (now.minute >= (isOnThisSide('bedroom') ? IN_BED_BY : ON_THE_WAY_HOME_BY) && !isLastTramWaiting(village, now))
      return goToBed()
    if ((goesToTheBeach && beachcomber.goAlong()) || (buildsPlans && isOnThisSide('post-office') && planner.goAlong()))
      return
    const toBits = takesThingsApart && isOnThisSide('bedroom') ? apartErrand(session) : null
    if (toBits) {
      diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room}: kerb day, ${toBits.thing}`)
      goToThing(toBits.room, toBits.thing)
      return deal()
    }
    const isWorthGoing = (room: RoomId) => isOnThisSide(room) || (goesDownTheLine && isOnThisSide('bedroom') && now.minute < NO_TRIPS_AFTER && canRide(now, rooms[room].area))
    const broken = looksIntoThings ? everyPart(village).filter(({ id }) => canFind(village, now, id) && isWorthGoing(ROOM_OF[id]!)) : []
    const nearest = broken.find(({ id }) => ROOM_OF[id] === shown().room) ?? broken[0]
    if (nearest) {
      diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room}: looks into ${nearest.id}`)
      goToThing(ROOM_OF[nearest.id]!, thingOf(nearest.id))
      deal()
      if (!save().asked.includes(nearest.id))
        throw new Error(`Looked into ${nearest.id}, and it is not in the notebook`)
      return
    }
    // Anybody who is standing beside a free go has it.
    const game = pier.toPlayHere(now)
    if (game) {
      diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room}: ${game}`)
      goToThing(shown().room, thingOf(OPENS_WITH[game]))
      return deal()
    }
    for (const id of now.asked.filter(job => now.measured.includes(job) && stillToPrint(village, now, job) > 0)) {
      const { plastic } = find(village, id)
      if (now.spools[plastic] < uses(find(village, id)))
        list = [...new Set([...list, plastic])]
      if (find(village, id).big && !now.printers.some(({ kind }) => kind === 'large'))
        list = [...new Set<PlasticId | GearId>([...list, 'large-printer'])]
    }
    for (const { plastic, things } of [...now.plates, ...ownPrinters(now).flatMap(printer => platesFor(now, printer).flatMap(([first]) => first ?? []))]) {
      if (now.spools[plastic] < things.length)
        list = [...new Set([...list, plastic])]
    }
    // You sent for it, and it has come. Nobody stands at a printer without it while it sits outside.
    const isWaitedFor = ({ spools }: Save['deliveries'][number]) => now.asked.some(id => now.measured.includes(id) && stillToPrint(village, now, id) > 0 && now.spools[find(village, id).plastic] < uses(find(village, id)) && spools[find(village, id).plastic])
    if (isOnThisSide('garden') && onTheStep(now).some(isWaitedFor)) {
      diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room}: opens the parcel`)
      goToThing('garden', 'parcel')
      return deal()
    }
    if (sendForIt())
      diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room}: sends for ${list.join()}`)
    // A parcel on the step is opened by anybody at home, by anybody with nothing to print until they do, and by anybody who is
    // short of what is in it: the printer's page says so, and the line at the bottom does not.
    const onStep = onTheStep(save())
    const isShort = onStep.some(({ spools }) => list.some(item => spools[item as PlasticId]))
    const isHandy = rooms[shown().room].area === 'home' || (isOnThisSide('garden') && usefulPrinters(now).length === 0)
    if (onStep.length > 0 && (isShort || isHandy)) {
      goToThing('garden', 'parcel')
      return deal()
    }
    // What is on its way is nothing to buy.
    if (ordersByVan)
      list = list.filter(item => !save().deliveries.some(({ spools }) => spools[item as PlasticId]))
    const { to: wanted, words } = guide(village, save(), null, shown().room)
    // A day out is only ever a suggestion.
    const to = !goesDownTheLine && wanted && 'thing' in wanted && wanted.thing === 'railcar' ? null : wanted
    if (words.includes('backpack'))
      list = ['backpack', ...list]
    // Enough for one plate may not be enough for the box. Whoever is sent to a counter for some comes away with it.
    const short = village.plastics.find(({ id }) => words.startsWith(`You need more ${id} `))
    if (short)
      list = [...new Set([...list, short.id])]
    const isAtThePrinter = to && 'thing' in to && rooms[to.room].things.find(({ id }) => id === to.thing)!.use.kind === 'printer'
    diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room} £${now.cash}: ${words}`)
    const buy = errand()
    if (to && !isAtThePrinter) {
      if ('who' in to)
        goToPerson(to.who)
      else if ('door' in to)
        goToDoor(to.room, to.door)
      else
        goToThing(to.room, to.thing)
      return deal()
    }
    const [printer] = usefulPrinters(now)
    if (printer !== undefined) {
      goToThing(workshopOf(now), `printer-${printer}`)
      return deal()
    }
    if (buy) {
      buy()
      return deal()
    }
    if (now.shelf.some(print => print.for || now.asked.some(id => isForJob(id)(print))))
      goToThing(workshopOf(now), 'shelf')
    else if (now.minute >= 20 * 60)
      goToBed()
    else
      until(() => shown().line !== null, 20)
    deal()
  }

  return { doSomething, deal, goTo, save, visited, diary, wanting: () => list, played: pier.played }
}

/** Plays until the morning after the light comes back, and says how it went. If the robot gets stuck, so does this, with the last few things it did. */
export function playToTheEnd(session: Session, options: RobotOptions = {}) {
  const robot = createRobot(session, options)
  const { save, diary, visited, wanting, played } = robot
  const mended = () => village.parts.filter(({ id, pieces = 1 }) => (save().fitted[id]?.pieces ?? 0) >= pieces).length
  const mendedAway = () => village.extras.filter(({ id, set }) => villages.some(one => one.id === set) && isDone(village, save(), id)).length
  let leastCash = Number.POSITIVE_INFINITY
  let mostJobs = 0
  const parcels = new Set<string>()
  for (let turn = 0; turn < 6000 && !save().seen.includes(THE_END) && save().day < 60; turn++) {
    try {
      robot.doSomething()
    }
    catch (error) {
      throw new Error(`${(error as Error).message}\n${mended()} mended, buying ${wanting().join()}\n${diary.slice(-14).join('\n')}`, { cause: error })
    }
    // Closing the app at any moment, and opening it again, has to give back this very game.
    const written = JSON.stringify(save())
    const read = decodeSave(village, JSON.parse(written))
    if (!read.ok)
      throw new Error(`The save would not open again: ${read.reason === 'invalid' ? read.detail : read.reason}\n${diary.slice(-4).join('\n')}`)
    expect(read.value).toEqual(JSON.parse(written))
    leastCash = Math.min(leastCash, save().cash)
    mostJobs = Math.max(mostJobs, save().asked.length)
    save().deliveries.forEach(({ id, day }) => parcels.add(`${id} ${day}`))
  }
  return { save: save(), mended: mended(), mendedAway: mendedAway(), leastCash, mostJobs, visited, played, parcels: parcels.size, lately: `${diary.slice(-12).join('\n')}\nbuying ${wanting().join()}\n` }
}
