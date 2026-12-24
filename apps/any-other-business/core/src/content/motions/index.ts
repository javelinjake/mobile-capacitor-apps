import type { Motion } from '../../types'
import anand from './one-offs/anand.json'
import brenda from './one-offs/brenda.json'
import clive from './one-offs/clive.json'
import dot from './one-offs/dot.json'
import dove from './one-offs/dove.json'
import featherstone from './one-offs/featherstone.json'
import gerald from './one-offs/gerald.json'
import kev from './one-offs/kev.json'
import maureen from './one-offs/maureen.json'
import nigel from './one-offs/nigel.json'
import olive from './one-offs/olive.json'
import pike from './one-offs/pike.json'
import quentin from './one-offs/quentin.json'
import rook from './one-offs/rook.json'
import sandra from './one-offs/sandra.json'
import rare from './rare.json'
import seasonal from './seasonal.json'
import bellsStory from './stories/bells.json'
import benchStory from './stories/bench.json'
import blueDoorStory from './stories/blue-door.json'
import busStory from './stories/bus.json'
import cakeStory from './stories/cake.json'
import calendarStory from './stories/calendar.json'
import capsuleStory from './stories/capsule.json'
import columnStory from './stories/column.json'
import duckVotesStory from './stories/duck-votes.json'
import finesStory from './stories/fines.json'
import hallKeyStory from './stories/hall-key.json'
import hedgeStory from './stories/hedge.json'
import kerbStory from './stories/kerb.json'
import kevStory from './stories/kev.json'
import lakeStory from './stories/lake.json'
import manorStory from './stories/manor.json'
import minutesStory from './stories/minutes.json'
import nightBreadStory from './stories/night-bread.json'
import oliveStory from './stories/olive.json'
import potholeStory from './stories/pothole.json'
import roofStory from './stories/roof.json'
import shedStory from './stories/shed.json'
import signStory from './stories/sign.json'
import statueStory from './stories/statue.json'
import twinTownStory from './stories/twin-town.json'

/**
 * TypeScript reads a JSON file’s ids as plain text, so this is where they become motions. `check-content` proves that
 * every one of them really is one.
 */
function motions(...files: unknown[][]): Motion[] {
  return files.flat() as Motion[]
}

/** Fresh motions that need nothing set up, one file for each regular. */
export const ONE_OFFS = motions(
  anand,
  brenda,
  clive,
  dot,
  dove,
  featherstone,
  gerald,
  kev,
  maureen,
  nigel,
  olive,
  pike,
  quentin,
  rook,
  sandra,
)

/** Running stories, each played out over a term. */
export const STORIES = {
  'bells': motions(bellsStory),
  'bench': motions(benchStory),
  'blue-door': motions(blueDoorStory),
  'bus': motions(busStory),
  'cake': motions(cakeStory),
  'calendar': motions(calendarStory),
  'capsule': motions(capsuleStory),
  'column': motions(columnStory),
  'duck-votes': motions(duckVotesStory),
  'fines': motions(finesStory),
  'hall-key': motions(hallKeyStory),
  'hedge': motions(hedgeStory),
  'kerb': motions(kerbStory),
  'kev': motions(kevStory),
  'lake': motions(lakeStory),
  'manor': motions(manorStory),
  'minutes': motions(minutesStory),
  'night-bread': motions(nightBreadStory),
  'olive': motions(oliveStory),
  'pothole': motions(potholeStory),
  'roof': motions(roofStory),
  'shed': motions(shedStory),
  'sign': motions(signStory),
  'statue': motions(statueStory),
  'twin-town': motions(twinTownStory),
}

/** Locked to their months. */
export const SEASONAL = motions(seasonal)

/** Seen about once every ten terms. */
export const RARE = motions(rare)

export const MOTIONS: Motion[] = [...ONE_OFFS, ...Object.values(STORIES).flat(), ...SEASONAL, ...RARE]
