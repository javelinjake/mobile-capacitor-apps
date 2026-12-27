import type { Rng } from '@ld/utils/random/rng'
import type { Placed } from './packing'
import type { PlateKind } from './printers'
import type { Block, Box, PlasticId, Print, Save, Village } from './types'
import { isFriday, isMonday } from './calendar'
import { createDice } from './dice'
import { blockOf, countFitted, findItem, forSale, salePlastic, uses } from './items'
import { packLazily, packWell, totalHeight } from './packing'
import { BIG_PLATE, ownPrinters, plateSize, printing } from './printers'
import { bank } from './takings'

/**
 * What people order from your pegboard: a box of several things in one plastic, wanted all together. How many come of a
 * morning, what is in them, how far each has got, and being paid.
 */

/** Something out of a box, and the room it takes. */
export interface BoxThing { item: string, for: string, block: Block }

/** How many new boxes this morning brings, while the book has room for them. */
export function boxesToday(village: Village, save: Save): number {
  const has = (part: string) => save.fitted[part] !== undefined
  const { aDay, secondFromParts, withVisitors, onMarketDay } = village.rules.boxes
  return aDay
    + (countFitted(village, save) >= secondFromParts ? 1 : 0)
    + (has('ticket-machine-gear') ? withVisitors : 0)
    + (has('lantern-clips') && isFriday(save.day) ? onMarketDay : 0)
}

/** How many more the book has room for. */
export const roomInTheBook = (village: Village, save: Save): number => Math.max(0, village.rules.boxes.bookHolds - save.boxes.length)

/**
 * This morning's boxes, on the end of the ones still waiting. On a Monday the friends of people from the stall come first.
 * Nothing comes while the garden gate is shut, because nobody could post it.
 */
export function morningBoxes(village: Village, save: Save): Save {
  if (!save.open.includes('street'))
    return save
  let after = save
  for (let index = Math.min(boxesToday(village, save), roomInTheBook(village, save)); index > 0; index--)
    after = oneMore(village, after)
  return after
}

function oneMore(village: Village, save: Save): Save {
  const id = `box-${save.nextBox}`
  const dice = createDice(save, id)
  const isMade = (item: string) => forSale(village, save).some(thing => thing.id === item)
  const friends = isMonday(save.day) ? save.friends.filter(isMade) : []
  const theirs = friends.length > 0 ? drawBox(village, save, id, dice, friends) : null
  const box = theirs ?? drawBox(village, save, id, dice, [])
  if (!box)
    return save
  return { ...save, boxes: [...save.boxes, box], nextBox: save.nextBox + 1, friends: theirs ? without(save.friends, theirs) : save.friends }
}

/** Whoever got what they were told about has it on order now. Anybody who wanted it in another plastic asks next Monday. */
function without(friends: string[], { pieces }: Box): string[] {
  const got = pieces.map(({ item }) => item)
  return friends.filter((item) => {
    const index = got.indexOf(item)
    if (index >= 0)
      got.splice(index, 1)
    return index < 0
  })
}

/** Everything in a box that goes on a plate, whatever has been done about it. A big thing has a plate to itself, and no block. */
export function thingsIn(village: Village, { id, pieces }: Box): BoxThing[] {
  return pieces.flatMap(({ item }) => {
    const block = blockOf(village, item)
    return block ? [{ item, for: id, block }] : []
  })
}

/** The plates it was drawn for. */
export const drawnFor = ({ isLarge }: Box): PlateKind => isLarge ? 'large' : 'small'

/** "Fill it for me", for the whole of it, on the plates it was drawn for. */
export const lazyWay = (village: Village, save: Save, box: Box): Placed<BoxThing>[][] => packLazily(plateSize(village, save, drawnFor(box)), thingsIn(village, box))

/**
 * The way it is measured against, which is always the same one for the same box and the same plates. A large box can be
 * laid out on small ones and the other way about, and what is quick on one is not quick on the other.
 */
export function goodWay(village: Village, save: Save, box: Box, kind = drawnFor(box)): Placed<BoxThing>[][] {
  return packWell(plateSize(village, save, kind), thingsIn(village, box), createDice({ seed: save.seed, day: box.day }, `packing ${box.id}`))
}

const isWorthPacking = (village: Village, save: Save, box: Box) => totalHeight(goodWay(village, save, box)) < totalHeight(lazyWay(village, save, box))

/** All of it goes on one plate just as it comes, with nothing higher than one square. */
function isHardToGetWrong(village: Village, save: Save, box: Box): boolean {
  const plates = lazyWay(village, save, box)
  return plates.length === 1 && totalHeight(plates) === 1
}

/** Every thing comes round once before any comes round twice. */
function deal(things: string[], count: number, dice: Rng): string[] {
  const chosen: string[] = []
  while (things.length > 0 && chosen.length < count)
    chosen.push(...dice.shuffle(things))
  return chosen.slice(0, Math.max(0, count))
}

/**
 * Whose turn it is to write. Everybody has one before anybody has a second, in an order that each village has of its own, and
 * whoever has a box in the book already is passed over.
 */
function nextToWrite({ rules }: Village, { seed, boxes, nextBox }: Save): number {
  const { senders } = rules.boxes
  const inTurn = createDice({ seed, day: 0 }, 'who writes').shuffle(Array.from({ length: senders }, (_, sender) => sender))
  const waiting = new Set(boxes.map(({ note }) => note % senders))
  const from = nextBox % senders
  return [...inTurn.slice(from), ...inTurn.slice(0, from)].find(sender => !waiting.has(sender)) ?? inTurn[from]!
}

/**
 * Draws one until packing it well is quicker than packing it as it comes, so that turning something over is always worth
 * it. The very first is the other way about: it is there to find out what a plate is with. Null when that never happens,
 * which with next to nothing on the pegboard it might not. `friends` are things that have to be in it: the first says the
 * plastic, and the others come along if they are made in that one too.
 */
function drawBox(village: Village, save: Save, id: string, dice: Rng, friends: string[]): Box | null {
  const { first, small, large, mostDraws } = village.rules.boxes
  const note = nextToWrite(village, save)
  const made = (item: string) => salePlastic(village, save, item)
  const lead = friends.filter(item => made(item) === made(friends[0]!)).slice(0, small.most)
  const couldBeLarge = countFitted(village, save) >= large.fromParts && ownPrinters(save).some(({ kind }) => kind === 'large')
  const isLarge = couldBeLarge && dice.int(1, 100) <= large.outOfAHundred && lead.every(item => large.plastics.includes(made(item)))
  // A big thing has the whole plate to itself, so nobody gets one in a box unless a friend told them about it.
  const things = forSale(village, save).map(({ id: item }) => item).filter(item => blockOf(village, item) && (!isLarge || large.plastics.includes(made(item))))
  // On a bigger plate so few lie down just as they come, and nobody would ever send a second box.
  const few = save.nextBox === 1 || !save.rewards.includes(BIG_PLATE) ? first[save.nextBox - 1] : undefined
  const { fewest, most } = isLarge ? large : few ? { fewest: few, most: few } : small
  const isRight = few && save.nextBox === 1 ? isHardToGetWrong : isWorthPacking
  for (let draw = 0; draw < mostDraws; draw++) {
    // Whichever thing comes up says the plastic, so what you have most kinds of is what gets ordered most.
    const plastic: PlasticId = made(lead[0] ?? dice.pick(things))
    const kinds = things.filter(item => made(item) === plastic)
    // There are hardly more kinds than a large box has room for. With one of each, every one of them would be the same box.
    const some = isLarge ? dice.shuffle(kinds).slice(0, dice.int(large.fewestKinds, large.mostKinds)) : kinds
    const chosen = [...lead, ...deal(some, dice.int(fewest, most) - lead.length, dice)]
    const box: Box = {
      id,
      plastic,
      ...(isLarge ? { isLarge: true } : {}),
      pieces: chosen.map(item => ({ item, price: findItem(village, item).sells, isDone: false })),
      day: save.day,
      note,
    }
    if (isRight(village, save, box))
      return box
  }
  return null
}

const isIn = ({ id }: Box) => (print: { for?: string }) => print.for === id

/** What is still to go on a plate or a printer, out of everything that is in it. */
export function stillToLay(save: Save, box: Box): string[] {
  const coming = [...printing(save).filter(isIn(box)).map(({ part }) => part), ...save.plates.flatMap(({ things }) => things).filter(isIn(box)).map(({ item }) => item)]
  return box.pieces.filter(({ isDone }) => !isDone).map(({ item }) => item).filter((item) => {
    const index = coming.indexOf(item)
    if (index >= 0)
      coming.splice(index, 1)
    return index < 0
  })
}

/** How far a box has got, going by whatever in it is furthest behind. */
export type BoxStage = 'to-lay' | 'waiting' | 'printing' | 'ready' | 'with-you'

export function boxStage(save: Save, box: Box): BoxStage {
  if (save.carrying.some(isIn(box)))
    return 'with-you'
  if (save.shelf.some(isIn(box)))
    return 'ready'
  if (stillToLay(save, box).length > 0)
    return 'to-lay'
  return save.plates.some(({ things }) => things.some(isIn(box))) ? 'waiting' : 'printing'
}

/** Only the ones with something in them that you have not seen to yet, oldest first. */
export const boxesToLay = (save: Save): Box[] => save.boxes.filter(box => boxStage(save, box) === 'to-lay')

/** Prints' worth of plastic for all of that. Something big takes more than one. */
export const plasticToFinish = (village: Village, save: Save, box: Box): number => stillToLay(save, box).reduce((sum, item) => sum + uses(findItem(village, item)), 0)

/** What Pat gives you for it. */
export const boxPays = ({ pieces }: Box): number => pieces.reduce((sum, { price }) => sum + price, 0)

/**
 * These have just come off. Each goes in its box, and a box with everything in it goes on the shelf as one parcel. One you
 * packed as well as the good way counts towards knowing how.
 */
export function intoBoxes(save: Save, prints: readonly Print[]): Save {
  let after = save
  for (const print of prints) {
    const box = after.boxes.find(({ id }) => id === print.for)
    const index = box?.pieces.findIndex(({ item, isDone }) => item === print.part && !isDone) ?? -1
    if (!box || index < 0)
      continue
    const now = { ...box, pieces: box.pieces.map((piece, position) => position === index ? { ...piece, isDone: true } : piece) }
    after = { ...after, boxes: after.boxes.map(other => other === box ? now : other) }
    if (now.pieces.every(({ isDone }) => isDone))
      after = finished(after, now)
  }
  return after
}

/** A whole box, to carry and to post. It goes by the first thing in it. */
export const parcelOf = ({ id, plastic, pieces }: Box): Print => ({ part: pieces[0]!.item, plastic, for: id })

function finished(save: Save, box: Box): Save {
  return {
    ...save,
    shelf: [...save.shelf, parcelOf(box)],
    skills: box.isNeat ? { ...save.skills, plate: (save.skills.plate ?? 0) + 1 } : save.skills,
  }
}

/** These boxes have reached Pat: they are paid for, all at once, and gone from the book. */
export function payFor(save: Save, boxIds: readonly string[]): Save {
  const posted = save.boxes.filter(({ id }) => boxIds.includes(id))
  if (posted.length === 0)
    return save
  const money = posted.reduce((sum, box) => sum + boxPays(box), 0)
  return bank({ ...save, boxes: save.boxes.filter(box => !posted.includes(box)) }, { what: 'posted', count: posted.length, money })
}
