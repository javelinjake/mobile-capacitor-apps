import type { clocksGame, Who } from '@ld/little-fixing-core'
import type { Look } from '../../kit/looks'
import type { Brush } from '../../paint'
import type { Person } from '../../people'
import { FLOORS } from '../../kit/floors'
import { bricked, painted, PAPERS, planked, striped, tinned } from '../../kit/papers'
import { box, outlined, PLUM, scatter, shade } from '../../paint'
import { paintPerson, paintPlayer, PERSON } from '../../people'
import { paintWaves } from './outdoors'
import { CLOSE_UP } from './parts'

/** What is behind each clock, and who is standing under it with you, looking up. */

/** How much of the bottom of the picture is floor. */
export const FLOOR = 24

interface Behind {
  wall: Look
  floor: Look
  /** Whoever’s clock it is, on the right, and anybody who has come to see. */
  who: readonly Who[]
}

const grass: Look = (brush, x, y, width, height) => {
  box(brush, '#7DBB62', x, y, width, height)
  for (let blade = 0; blade < width; blade += 5)
    box(brush, scatter(blade, 3) > 0.5 ? '#94CC76' : '#69A852', x + blade, y + Math.floor(scatter(blade, 7) * height), 2, 1)
}

/** Out of doors: a pale March sky, a cloud or two, and whatever the edge of it is. */
function sky(edge: string, tall: number): Look {
  return (brush, x, y, width, height) => {
    box(brush, '#BFE3F2', x, y, width, height)
    box(brush, '#D7EEF6', x, y + Math.floor(height * 0.55), width, Math.ceil(height * 0.45))
    for (const [across, down, wide] of [[0.08, 0.16, 26], [0.74, 0.1, 34], [0.86, 0.42, 20], [0.02, 0.5, 16]] as const) {
      box(brush, '#FFFFFF', x + Math.floor(width * across), y + Math.floor(height * down), wide, 4)
      box(brush, '#FFFFFF', x + Math.floor(width * across) + 5, y + Math.floor(height * down) - 3, wide - 12, 3)
    }
    for (let across = 0; across < width; across += 6)
      box(brush, edge, x + across, y + height - tall - Math.floor(scatter(across, 2) * 5), 6, tall + 5)
  }
}

const BEHIND: Record<clocksGame.AnyClockId, Behind> = {
  'kitchen': { wall: PAPERS.tiles, floor: FLOORS.flags, who: ['Bex'] },
  'post-office': { wall: PAPERS.butter, floor: FLOORS.blueLino, who: ['Pat'] },
  'cafe': { wall: PAPERS.mint, floor: FLOORS.teaLino, who: ['Sunita'] },
  'flats': { wall: striped('#5D5A8C', '#565384', { spot: '#F2D27A' }), floor: FLOORS.plumCarpet, who: ['Dev'] },
  'allotments': { wall: sky('#5E9E55', 12), floor: grass, who: ['Joyce'] },
  'station': { wall: bricked('#9C6A58', ['#C98A72', '#BF7F68', '#D0947C']), floor: FLOORS.flags, who: [] },
  'works': { wall: tinned('#B9BED3', '#DCE0EE', '#CBD0E2'), floor: FLOORS.concrete, who: ['Tomasz'] },
  'arcade': { wall: painted('#5A4A86', '#50417A'), floor: FLOORS.arcade, who: ['Mr Cole', 'Kit'] },
  'harbour': { wall: sky('#5BB0CC', 8), floor: FLOORS.greyPlanks, who: ['Noor', 'Mags'] },
  'much-rattling': { wall: planked(['#8A6A55', '#836450', '#917059'], '#6B4F40'), floor: FLOORS.darkBoards, who: ['Cyril'] },
}

/** Whoever is there with you. Arthur can hear the station’s from the tram stop, so nobody is. */
export const standingBy = (id: clocksGame.AnyClockId): readonly Who[] => BEHIND[id].who

const FEET = 5
const BESIDE = 4

/** Somebody on the floor of it, looking up at the clock from whichever side. */
function stand(brush: Brush, person: Person, facing: 'left' | 'right', x: number, height: number) {
  shade(brush, x + 1, height - FEET - 2, PERSON.width - 2, 4)
  brush.drawImage(person[facing].stand, x, height - FEET - PERSON.height)
}

/** The ones that stand on the floor. The rest are up on the wall, in the middle of it. */
const STANDS: readonly clocksGame.AnyClockId[] = ['allotments', 'works', 'arcade', 'much-rattling']

/** Where the middle of the clock goes, in a picture this big. */
export function middleOf(id: clocksGame.AnyClockId, { width, height }: { width: number, height: number }) {
  const y = STANDS.includes(id) ? height - FLOOR + 10 - CLOSE_UP.height / 2 : Math.floor((height - FLOOR + 14) / 2)
  return { x: Math.floor(width / 2), y: Math.max(CLOSE_UP.height / 2 + 2, y) }
}

/** The wall and the floor, the whole size of the picture. */
export function paintBehind(brush: Brush, id: clocksGame.AnyClockId, width: number, height: number) {
  const { wall, floor } = BEHIND[id]
  wall(brush, 0, 0, width, height - FLOOR)
  floor(brush, 0, height - FLOOR, width, FLOOR)
  box(brush, PLUM, 0, height - FLOOR, width, 1)
  // The tide clock is on a post, at the end of everything.
  if (id === 'harbour') {
    const { x, y } = middleOf(id, { width, height })
    outlined(brush, '#8A5A3C', x - 5, y + 16, 10, Math.max(4, height - FLOOR - y - 16))
  }
}

/** You on the left and them on the right, both looking up at it. A small jump from everybody once it is on. `wave` is for the harbour. */
export function paintLookers(brush: Brush, id: clocksGame.AnyClockId, width: number, height: number, { hop, wave }: { hop: number, wave: number }) {
  if (id === 'harbour')
    paintWaves(brush, width, height - FLOOR, wave * (height - FLOOR - middleOf(id, { width, height }).y))
  const up = Math.round(hop * 5)
  stand(brush, paintPlayer(), 'right', BESIDE, height - up)
  standingBy(id).forEach((who, index) => stand(brush, paintPerson(who), 'left', width - PERSON.width - BESIDE - index * (PERSON.width + 1), height - (index === 0 ? up : Math.round(hop * 3))))
}

/** The front of the tram stop, with Arthur in it, for whoever has asked to see the list. Two of his bills are for things that have been. */
export function paintArthurs(brush: Brush, width: number, height: number) {
  striped('#3C8F8A', '#37847F', { wide: 12 })(brush, 0, 0, width, height - FLOOR)
  FLOORS.flags(brush, 0, height - FLOOR, width, FLOOR)
  box(brush, PLUM, 0, height - FLOOR, width, 1)
  stand(brush, paintPlayer(), 'right', BESIDE, height)
  stand(brush, paintPerson('Arthur'), 'left', width - PERSON.width - BESIDE, height)
}
