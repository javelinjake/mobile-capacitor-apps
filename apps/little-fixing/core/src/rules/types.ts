/** The shapes the rules work on: the village (fixed, from village.json) and the save (one player's game). */

export type AreaId = 'home' | 'street' | 'harbour' | 'allotments' | 'pier' | 'station' | 'works' | 'observatory' | 'lighthouse'
export type PlaceId = 'box-room' | 'garage' | 'shop' | 'works-1' | 'works-2' | 'works-3'
export type PlasticId = 'PLA' | 'PETG' | 'TPU' | 'ASA' | 'Nylon'
export type Who
  = | 'Bex' | 'Len' | 'Pat' | 'Wren' | 'Marta' | 'Dev' | 'Mrs Lall' | 'Sunita' | 'Noor' | 'Mags' | 'Dov' | 'Kit'
    | 'Fitz' | 'Joyce' | 'Arthur' | 'Tomasz' | 'Ines' | 'Olwen' | 'Mr Cole' | 'Ida'
/** Where a travelling printer plugs in. */
export type BenchId = 'harbour' | 'allotments' | 'station' | 'observatory'

export interface Part {
  id: string
  number: number
  name: string
  /** How many come in one print, for a set of hooks or clips. */
  count?: number
  who: Who
  /** Where it is broken. */
  area: AreaId
  /** Where the person asks, when that is not where it is broken. */
  askAt?: AreaId
  clue: string
  plastic: PlasticId
  sizes: { name: string, mm: number }[]
  /** Village minutes for one print. */
  minutes: number
  /** Needs the large printer and three prints' worth of plastic. */
  big: boolean
  pays: number
  sells: number
  /** Parts that have to be fitted before anybody asks. */
  needs: string[]
  /** Parts that have to be fitted before you can take it on by looking at it. Nothing here at all when somebody has to ask. */
  findAfter?: string[]
  opens?: AreaId
  /** The smallest place of work this job waits for. */
  place?: PlaceId
  /** Only the lens gear: printed and fitted in pieces. */
  pieces?: number
}

/** Made only to sell: cable clips, plant pots and dragon eggs. Nobody's job, and always in demand. */
export interface Everyday {
  id: string
  name: string
  plastic: PlasticId
  minutes: number
  sells: number
}

export type GearId = 'small-printer' | 'large-printer' | 'travelling-printer' | 'backpack' | 'bike'
export type Seller = 'Pat' | 'Dov'

/** Something you buy once, except the small printer, which costs more each time. */
export interface Gear {
  id: GearId
  name: string
  costs: number
  soldBy: Seller
  /** What it does, in a few words. In `village.json`, `{carries}` is where the number out of `rules.carrying` goes. */
  goodFor: string
  /** The part that puts it on sale. */
  needs?: string
}

/**
 * The numbers that set the pace: how many, how often and how soon. Prices and print times are with the thing they belong
 * to. Times of day are minutes since midnight, so 420 is 7am, and anything that is a share of something is out of 100.
 * A rule that is handed the village reads them from there. The few that are not use the `rules` that `village.ts` gives.
 */
export interface Rules {
  /** What you have on the first morning. */
  start: { cash: number, canCarry: number, spools: Record<PlasticId, number> }
  /** `quietFrom` is when Bex goes home, and when a printer with hard feet has to stop. `nodOff` is 1am, as 1,500. */
  day: { starts: number, bedtime: number, quietFrom: number, nodOff: number }
  /** Mornings between one thing being fitted for somebody and the next thing they ask for. */
  asking: { morningsBetween: number }
  /** A print in the wrong plastic gives way after this many days: anywhere from the one to the other. */
  plastic: { printsInASpool: number, printsForABigPart: number, wrongOneCracksFrom: number, wrongOneCracksBy: number }
  /** How many things you can carry, once you have one. */
  carrying: Partial<Record<GearId, number>>
  /** Each small printer is this much dearer than the last. `travellingTakes` is 150 for half as long again. */
  printers: { nextSmallOneDearerBy: number, travellingTakes: number, /** Village minutes. */ travellingLongest: number }
  orders: {
    aDay: number
    /** One more a day for every so many parts fitted, and one more again for every so many once you have the shop. */
    partsForOneMore: number
    shopPartsForOneMore: number
    /** More a day once the ticket machine works, and more on a Friday once the market is lit. */
    withVisitors: number
    onMarketDay: number
    /** They stop coming when this many wait for every printer there is room for, so they never pile up. */
    aPrinterSpace: number
    /** Village minutes to put one in its box. */
    boxingTakes: number
  }
  /** `sells` is the most in one evening. What somebody will pay is a share of the price, `paysFrom` to `paysTo`. */
  stall: { opens: number, closes: number, sells: number, fewestToTalk: number, mostToTalk: number, paysFrom: number, paysTo: number, knocksOff: number }
  /** How many printers bring Dev, how many parts bring Marta, and what the old patterns take off a print to sell. */
  helpers: { devAtPrinters: number, martaAtParts: number, patternsSave: number }
  /** Things fitted in a plastic before the handheld can be printed in it. */
  shells: { partsForOne: number }
}

export interface Village {
  areas: { id: AreaId, name: string }[]
  /** Smallest first. */
  places: { id: PlaceId, name: string, costs: number, printers: number, /** The area that has to be open. */ area: AreaId }[]
  /** `inShort` is what fits on a button. */
  plastics: { id: PlasticId, costs: number, soldBy: Seller, goodFor: string, inShort: string }[]
  gear: Gear[]
  everyday: Everyday[]
  rules: Rules
  parts: Part[]
}

export interface Print {
  /** A part, or one of the everyday things. */
  part: string
  plastic: PlasticId
  /** An order's id, or `stall` for the Saturday box. Nothing when it is for whoever asked. */
  for?: string
  /** The workbench it is waiting on. Nothing when it is by your own printers. */
  bench?: BenchId
  /** The printer that made it, while it is still lying on it. Nothing once that has started something else, or a print from before the game kept this. */
  printer?: string
}

export interface Printer {
  id: string
  kind: 'small' | 'large' | 'travelling'
  /** What it is printing, and the village minutes left. */
  job: (Print & { left: number, takes: number }) | null
}

/** Something somebody bought from your pegboard. It waits as long as it takes. */
export interface Order {
  id: string
  item: string
  price: number
  /** Which of the short notes came with it (`story/orders.ts`). */
  note: number
}

/** One line of the day's takings. */
export interface Entry {
  what: 'mended' | 'posted' | 'stall' | 'bought'
  /** What was bought. */
  name?: string
  count: number
  /** Pounds in, or out when it is less than nothing. */
  money: number
}

/** Your answer to a customer on the stall. */
export type Answer = 'ticket' | 'fifth-off' | 'whose'

/** The whole state of a game. If it is not in here, it does not survive closing the app. */
export interface Save {
  version: 1
  /** Every surprise in this village comes from this and the day, so opening the app again never changes one. */
  seed: number
  day: number
  /** Since midnight, so 420 is 7am. Runs past 1,440 up to 1am. */
  minute: number
  cash: number
  /** The areas whose way in is mended. Past the high street you need the ticket as well: ask `canGo`. */
  open: AreaId[]
  hasTicket: boolean
  place: PlaceId
  /** In the notebook, not fitted yet. */
  asked: string[]
  measured: string[]
  /** Of those in the notebook, the ones you took on yourself, before anybody asked. */
  found: string[]
  fitted: Record<string, { day: number, plastic: PlasticId, pieces: number }>
  /** Person to day. */
  lastFitted: Partial<Record<Who, number>>
  /** Fitted in the wrong plastic: the day each one gives way. */
  cracks: { part: string, day: number }[]
  printers: Printer[]
  /** Prints left of each plastic. */
  spools: Record<PlasticId, number>
  /** Finished, waiting at the printers or on a workbench. */
  shelf: Print[]
  /** In your hands or on your back: parts to fit, and parcels to post. */
  carrying: Print[]
  canCarry: number
  /** What you have bought, the small printers aside. */
  gear: GearId[]
  /** Oldest first. */
  orders: Order[]
  /** The number the next order gets. */
  nextOrder: number
  /** In the box for the stall: how many of each. */
  stock: Record<string, number>
  /** A friend of somebody on the stall, who orders on Monday. */
  friends: string[]
  /** The day of the last stall, so there is one a week. */
  lastStall: number
  /** Since you got up. */
  today: Entry[]
  /** Story scenes already played, by id. */
  seen: string[]
}

/** Why a print cannot start. */
export type WhyNot = 'busy' | 'not-measured' | 'too-big' | 'no-plastic' | 'quiet'
