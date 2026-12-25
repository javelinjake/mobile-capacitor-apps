import type { Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { helpers, isThere, ownPrinters, rooms, village } from '@ld/little-fixing-core'
import { paintPegs, PEGBOARD } from '../art/home/pegboard'
import { paintBenchSpool, paintCoverUp, paintLittleFixings, paintNightCrate, paintNightLampLit, paintPackingTable, paintPrinterBoxes, paintShop, paintShopCounter, paintShopLamp, paintShopLit, paintTin, SHOP_BENCHES, SHOP_LAMP, SHOP_PEGS, SHOP_PICTURE } from '../art/insides/shop'
import { paintChair } from '../art/kit/furniture'
import { paintHousePlant } from '../art/kit/small-things'
import { catSprite, finishSprites, printerSprites, shelfSprite } from './common'
import { still, whileIt } from './harbour-helpers'

/** Your shop. It fills up as the printers come, and it is still a shop when they have gone to the works. */

const { left, top, width, height } = SHOP_PICTURE
const picture = { x: -left, y: -top, width, height }

const isYourWorkshop = (save: Save) => save.place === 'shop'
/** The map says what has turned up so far, so the picture asks the map. */
function isHere(id: string) {
  const thing = rooms.shop.things.find(candidate => candidate.id === id)!
  return (save: Save) => isThere(save, thing)
}
const isMartaIn = (save: Save) => helpers(village, save).includes('Marta')

const printers = SHOP_BENCHES.rows.flatMap((y, row) => Array.from({ length: 4 }, (_, bay) =>
  printerSprites(row * 4 + bay, bay * SHOP_BENCHES.bay, y + SHOP_BENCHES.feet, isYourWorkshop))).flat()

/** A reel turns up beside each printer. A large one stands in front of its own. */
const spools = SHOP_BENCHES.rows.flatMap((y, row) => Array.from({ length: 4 }, (_, bay): Sprite => ({
  name: `spool-${row * 4 + bay}`,
  sheet: 'bench-spool',
  x: bay * SHOP_BENCHES.bay + 29,
  feet: y + 11,
  looks: which => paintBenchSpool(Number(which)),
  now: ({ save }) => isYourWorkshop(save) && ownPrinters(save).length > row * 4 + bay ? String((bay + row * 2) % 4) : null,
})))

/** More of the first things you ever mended, eight to a bench. */
const fixings = SHOP_BENCHES.rows.map((y, row): Sprite => ({
  name: `fixings-${row}`,
  x: 0,
  feet: y + 17,
  looks: name => paintLittleFixings(name.split('/').filter(Boolean)),
  now: ({ save }) => isYourWorkshop(save) ? null : village.parts.filter(({ id }) => save.fitted[id]).map(({ id }) => id).slice(row * 8, row * 8 + 8).join('/'),
}))

const pegsNow = ({ save }: Pick<Moment, 'save'>) => village.parts.map(({ id }) => save.fitted[id] ? id : '').join('/')

export const shop: Place = {
  paint: paintShop,
  paintLit: paintShopLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { name: 'pegs', layer: 'floor', x: SHOP_PEGS.x, feet: SHOP_PEGS.y + PEGBOARD.height, looks: name => paintPegs(name.split('/')), now: pegsNow },
    still('cover-up', 50, -16, paintCoverUp, { layer: 'floor', now: whileIt(isHere('boxes')) }),
    ...spools,
    ...printers,
    ...fixings,
    shelfSprite(176, 20, isYourWorkshop),
    ...finishSprites(176, 20, isYourWorkshop),
    still('counter', 176, 80, paintShopCounter),
    { name: 'packing-table', x: 175, feet: 132, looks: { bare: () => paintPackingTable(false), busy: () => paintPackingTable(true) }, now: ({ save }) => isMartaIn(save) ? 'busy' : 'bare' },
    still('chair', 65, 159, () => paintChair({ facing: 'down', seat: 'teal' })),
    still('tin', 46, 159, paintTin, { now: whileIt(isHere('paint')) }),
    still('night-crate', 46, 159, paintNightCrate, { now: whileIt(isHere('flask')) }),
    still('night-lamp', 46, 159, paintNightLampLit, { isLit: true, now: whileIt(isHere('flask')) }),
    still('boxes', -1, 175, paintPrinterBoxes, { now: whileIt(isHere('boxes')) }),
    still('plant', 223, 175, () => paintHousePlant('tall', 'coral'), { now: whileIt(isHere('plant')) }),
    catSprite(158, 159),
    still('lamp', SHOP_LAMP.x, SHOP_LAMP.y + SHOP_LAMP.drop + 10, paintShopLamp, { layer: 'over' }),
  ],
  glows: [
    { x: left + 208, y: top + 40, reach: { x: 84, y: 80 } },
    { x: left + 80, y: top + 30, reach: { x: 120, y: 70 } },
    { x: left + 80, y: top + 96, reach: { x: 110, y: 50 }, when: isYourWorkshop },
    { x: left + 58, y: top + 140, reach: { x: 60, y: 48 }, when: isHere('flask') },
    { x: left + 128, y: top + 164, reach: { x: 70, y: 40 } },
  ],
}
