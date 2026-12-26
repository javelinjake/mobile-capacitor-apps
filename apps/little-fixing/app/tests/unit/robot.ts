import type { GearId, Laying, PlaceId, PlasticId, Printer, RoomId, Save, Slip, Tile, Who } from '@ld/little-fixing-core'
import type { Hand } from './hand'
import type { AppPage } from '@/game/pages'
import type { Session } from '@/game/session'
import { boxesToLay, canFind, canOrder, doorTowards, fillForMe, find, gearBought, guide, isForJob, measured, nextPlateFor, onTheStep, orderPlaced, ownPrinters, placeBought, plasticsByVan, platesLaid, plateStarted, printJob, ROOM_OF, rooms, sleepsInUntil, spareTaken, spoolBought, standOf, stillToPrint, thingOf, ticketBought, uses, village, whereIs, whyNot, whyNotGear, whyNotOrder, whyNotPlace, whyNotPlate, whyNotSpool } from '@ld/little-fixing-core'
import { createHand } from './hand'

const FRAME = 1 / 20
/** The last thing the story does, the morning after the light comes back. */
const THE_END = 'the-bolt'
const IN_BED_BY = 23 * 60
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
 * it can get to first, without waiting for anybody to ask. Its `hand` is how good it is at the bench. One that
 * `ordersByVan` sends for its filament and waits for the morning, and only goes to a counter for what it cannot pay the
 * van for.
 */
export interface RobotOptions {
  looksIntoThings?: boolean
  hand?: Hand
  ordersByVan?: boolean
}
export function createRobot(session: Session, { looksIntoThings = false, hand = 'neat', ordersByVan = false }: RobotOptions = {}) {
  const shown = () => session.getShown()
  const save = (): Save => shown().save
  const bench = createHand(session, hand)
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
  const isStill = () => session.dark === 0 && !session.walker.isMoving && !session.walker.isFollowing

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
      case 'bedtime': return session.goToBed(sleepsInUntil(village, save()) ? 'slept-in' : 'slept')
      case 'tram': return ride(shown().room === 'street' ? 'harbour' : 'street')
      default: return session.closePage()
    }
  }

  /** To the next stop, and off again when it gets there. */
  function ride(to: 'street' | 'harbour') {
    session.catchTram(to)
    until(() => shown().line !== null || shown().room === to, 12)
  }

  /** The right plastic, or any at all when you have none of it and cannot buy more. It will crack one day, and still pays. */
  function plasticFor(now: Save, id: string): PlasticId {
    const right = find(village, id).plastic
    if (now.spools[right] >= uses(find(village, id)) || whyNotSpool(village, now, right) !== 'money')
      return right
    return village.plastics.find(plastic => now.spools[plastic.id] >= uses(find(village, id)))?.id ?? right
  }

  /** What “Fill it for me” makes of each box that is still to lay out, on this printer. Good enough to know whether there is anything to do. */
  const platesFor = (now: Save, { kind }: Printer): Laying[][] => boxesToLay(now).map(box => fillForMe(village, now, box, kind === 'large' ? 'large' : 'small'))
  /** The first box it could make a start on. */
  const canLay = (now: Save, printer: Printer) => platesFor(now, printer).find(([first]) => first && !whyNotPlate(village, now, printer.id, first))

  /** Goes to the page and lays it out as well as it can. A plate there is not the plastic for goes last, or it is filled the lazy way. */
  function layOut(printer: Printer, lazily: Laying[]) {
    const box = save().boxes.find(({ id }) => id === lazily[0]!.things[0]!.for)!
    const plates = bench.layOut(box, printer.kind === 'large' ? 'large' : 'small')
    const could = plates.find(plate => !whyNotPlate(village, save(), printer.id, plate))
    session.act(from => platesLaid(village, from, could ? [could, ...plates.filter(plate => plate !== could)] : lazily, printer.id))
  }

  /** Jobs first, then whatever is laid out, then boxes. */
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

  function goTo(room: RoomId) {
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
      if (shown().line)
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
    if (shown().room === 'tram')
      until(() => shown().room !== 'tram', 30)
    const now = save()
    if (now.minute >= IN_BED_BY)
      return goToBed()
    const broken = looksIntoThings ? village.parts.filter(({ id }) => canFind(village, now, id)) : []
    const nearest = broken.find(({ id }) => ROOM_OF[id] === shown().room) ?? broken[0]
    if (nearest) {
      diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room}: looks into ${nearest.id}`)
      goToThing(ROOM_OF[nearest.id]!, thingOf(nearest.id))
      deal()
      if (!save().asked.includes(nearest.id))
        throw new Error(`Looked into ${nearest.id}, and it is not in the notebook`)
      return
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
    if (sendForIt())
      diary.push(`${now.day} ${Math.floor(now.minute / 60)}h ${shown().room}: sends for ${list.join()}`)
    // What is on its way is nothing to buy.
    if (ordersByVan)
      list = list.filter(item => !save().deliveries.some(({ spools }) => spools[item as PlasticId]))
    // A parcel on the step is opened by anybody who is at home, or has nothing to print until they do.
    const isHome = rooms[shown().room].area === 'home'
    if (onTheStep(now).length > 0 && (isHome || usefulPrinters(now).length === 0)) {
      goToThing('garden', 'parcel')
      return deal()
    }
    const { to, words } = guide(village, save(), null, shown().room)
    if (words.includes('backpack'))
      list = ['backpack', ...list]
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

  return { doSomething, save, visited, diary, wanting: () => list }
}

/** Plays until the morning after the light comes back, and says how it went. If the robot gets stuck, so does this, with the last few things it did. */
export function playToTheEnd(session: Session, options: RobotOptions = {}) {
  const robot = createRobot(session, options)
  const { save, diary, visited, wanting } = robot
  const mended = () => village.parts.filter(({ id, pieces = 1 }) => (save().fitted[id]?.pieces ?? 0) >= pieces).length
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
    leastCash = Math.min(leastCash, save().cash)
    mostJobs = Math.max(mostJobs, save().asked.length)
    save().deliveries.forEach(({ id, day }) => parcels.add(`${id} ${day}`))
  }
  return { save: save(), mended: mended(), leastCash, mostJobs, visited, parcels: parcels.size, lately: `${diary.slice(-12).join('\n')}\nbuying ${wanting().join()}\n` }
}
