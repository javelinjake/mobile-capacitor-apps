import type { HouseRule, JobKind, PartGain, PartId, Race, RoadSurface, RuleId, Surface } from '@ld/skirting-board-gp-core'
import { DEFAULT_TOUR, houseEntry, houseOfRace, isTourRace, PART_GAINS } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { placeLabel, RACE_LABEL } from './words'

/** The words of the tour. In the rules a gadget is a "race part": players already call motors and sponsors parts. */

const ROAD_RACE: Record<RoadSurface, string> = { wet: 'in the wet', rug: 'on rugs', oil: 'on oil', gravel: 'on gravel', dust: 'in the dust', sun: 'in the sun' }

/** What a race is called: the season's by name, one on tour by its room and what kind of race it is. */
export function raceLabel(race: Pick<Race, 'id' | 'kind' | 'layout'>): string {
  const { id, kind, layout } = race
  if (!isTourRace(id))
    return RACE_LABEL[id]
  const house = houseOfRace(id)
  const room = placeLabel(layout, house)
  switch (kind) {
    case 'slalom':
      return `${room} slalom`
    case 'road':
      return `${room} ${ROAD_RACE[houseEntry(house).road]}`
    case 'traffic':
      return `${room} rush hour`
    case 'relay':
      return `${room} relay`
    default:
      return `${room} sprint`
  }
}

/** What is spilt all over a house. */
export const ROAD_LABEL: Record<RoadSurface, string> = {
  wet: 'Wet floors all over the house',
  rug: 'Rugs all over the house',
  oil: 'Oil all over the house',
  gravel: 'Gravel all over the house',
  dust: 'Dust all over the house',
  sun: 'Hot sun all over the house',
}

export const RULE_LABEL: Record<RuleId, string> = {
  taps: 'Tapping pays',
  laps: 'Laps pay',
  batteries: 'Loose batteries',
  turbo: 'Turbo house',
  cars: 'Cheap cars',
  motors: 'Cheap motors',
  sponsors: 'Keen sponsors',
  crew: 'A bigger crew',
  lucky: 'Lucky house',
  prizes: 'Big prizes',
}

/** A percentage of ordinary, in words: "×3", "25% more", "40% less". */
function change(percent: number): string {
  if (percent >= 200)
    return `×${formatNumber(percent / 100)}`
  return percent > 100 ? `${formatNumber(percent - 100)}% more` : `${formatNumber(100 - percent)}% less`
}

const PRICED = { motor: 'motors', tap: 'tap power', car: 'new cars', sponsor: 'sponsors' } as const

/** What a house rule does, from the rule's own numbers. */
export function ruleWords(id: RuleId): string {
  const rule: HouseRule = DEFAULT_TOUR.rules[id]
  const { tapPay, lapPay, crewTaps, batteryGap, batteryPay, turboTaps, turboMs, luckyOneIn, luckyTimes, prizes, price = {} } = rule
  const facts = [
    tapPay && `taps pay ${change(tapPay)}`,
    crewTaps && `crew taps ×${formatNumber(crewTaps / 100)}`,
    batteryGap && `they come ×${formatNumber(100 / batteryGap)} as often`,
    batteryPay && `each pays ${change(batteryPay)}`,
    turboTaps && `the turbo takes ${change(turboTaps)} charging`,
    turboMs && `the turbo lasts ${change(turboMs)}`.replace('more', 'longer'),
    luckyOneIn && 'lucky taps come more often',
    luckyTimes && `they pay ${change(luckyTimes)}`,
    prizes && `race prizes pay ${change(prizes)}`,
    lapPay && `laps pay ${change(lapPay)}`,
    ...(Object.entries(price) as [keyof typeof PRICED, number][]).map(([kind, percent]) => `${PRICED[kind]} cost ${change(percent)}`),
  ].filter(fact => typeof fact === 'string')
  const text = facts.join(', ')
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`
}

/** What a job asks for. */
export function jobWords(kind: JobKind, target: number): string {
  const many = formatNumber(target)
  const medals = target === 1 ? 'a medal' : `${many} medals`
  switch (kind) {
    case 'taps':
      return `Tap ${many} times`
    case 'laps':
      return `Run ${many} laps`
    case 'caught':
      return `Catch ${many} loose batteries`
    case 'bought':
      return `Buy ${many} parts for the team`
    case 'turbos':
      return `Set off ${many} turbos`
    case 'medals':
      return `Win ${medals}, in any race`
    case 'golds':
      return `Win ${target === 1 ? 'a gold' : `${many} golds`}, in any race`
    case 'speed':
      return `Win ${medals} on Speed`
    case 'control':
      return `Win ${medals} on Control`
    case 'range':
      return `Win ${medals} on Range`
  }
}

export const PART_LABEL: Record<PartId, string> = {
  'wide-tyres': 'Wide tyres',
  'hill-gear': 'Hill gear',
  'rain-tyres': 'Rain tyres',
  'slim-nose': 'Slim nose',
  'quick-clips': 'Quick clips',
  'rug-rollers': 'Rug rollers',
  'cone-feeler': 'Cone feeler',
  'spare-cell': 'Spare cell',
  'gravel-guard': 'Gravel guard',
  'elbow-pads': 'Elbow pads',
  'dust-filter': 'Dust filter',
  'gold-axle': 'Gold axle',
  'oil-scraper': 'Oil scraper',
  'sun-shade': 'Sun shade',
  'toboggan': 'Toboggan',
  'soft-springs': 'Soft springs',
  'short-wheelbase': 'Short wheelbase',
  'mud-flaps': 'Mud flaps',
  'long-legs': 'Long legs',
  'pit-bell': 'Pit bell',
  'mountain-goat': 'Mountain goat',
  'solar-roof': 'Solar roof',
  'big-horn': 'Big horn',
  'silver-cog': 'Silver cog',
  'carpet-slippers': 'Carpet slippers',
  'tail-fin': 'Tail fin',
  'spiked-tyres': 'Spiked tyres',
  'steady-hands': 'Steady hands',
  'corner-lamp': 'Corner lamp',
  'twin-cells': 'Twin cells',
  'all-weather': 'All-weather kit',
  'feather-duster': 'Feather duster',
  'racing-line': 'Racing line',
  'all-floor': 'All-floor tyres',
  'clean-air': 'Clean air',
  'champions-key': 'Champion\'s key',
}

const GAIN_WHERE = { straight: 'on straights', bend: 'in bends', climb: 'on climbs', descent: 'downhill', traffic: 'in traffic' } as const
const SURFACE_WHERE: Record<Surface, string> = { wet: 'in the wet', rug: 'on rugs', oil: 'on oil', gravel: 'on gravel', dust: 'in dust', sun: 'in hot sun', cones: 'round cones' }

/** What a gadget does at a level, from its own numbers: "4% quicker in bends, 2% slower on straights". */
export function partWords(id: PartId, level: number): string {
  const { surfaces = {}, range, swap, ...places }: PartGain = PART_GAINS[id]
  const amount = (gain: number) => `${formatNumber(Math.abs(gain * level), { decimals: 1, trim: true })}%`
  // The same gain in several places is said once: "9% quicker in the wet and in dust".
  const groups = new Map<number, string[]>()
  const put = (gain: number, where: string) => groups.set(gain, [...(groups.get(gain) ?? []), where])
  for (const [place, gain] of Object.entries(places) as [keyof typeof GAIN_WHERE, number][])
    put(gain, GAIN_WHERE[place])
  for (const [surface, gain] of Object.entries(surfaces) as [Surface, number][])
    put(gain, SURFACE_WHERE[surface])
  return [
    ...[...groups].map(([gain, where]) => `${amount(gain)} ${gain > 0 ? 'quicker' : 'slower'} ${listed(where)}`),
    range && `battery goes ${amount(range)} further`,
    swap && `battery changes take ${amount(swap)} less time`,
  ].filter(Boolean).join(', ').replace(/^b/, 'B')
}

function listed(words: string[]): string {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}
