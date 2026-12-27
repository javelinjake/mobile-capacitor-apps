import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Place, Sprite } from './types'
import { apart, isTinHere, kerb } from '@ld/little-fixing-core'
import { levelOf, paintWorkbench } from '../art/home/workbench'
import { paintLeftOut, paintSkip } from '../art/street/kerb'
import { takeTurns } from './types'

/**
 * Kerb day: what is outside a door on a Wednesday, the skip by the works, and the bench in your room. Where they are is in
 * `core/src/games/apart.json`, and these stand on the same tiles.
 */

const TILE = 16
const feetAt = (y: number) => (y + 1) * TILE
/** Out on the pavement: in front of whatever is next door, and behind anybody standing at it. */
const OUT = 4
/** In the middle of its tiles, for a picture this wide. */
const middleOf = ([x, , width = 1]: readonly number[], wide: number) => (x! + width / 2) * TILE - wide / 2

const { DOORS: doors, SKIP: skip, BENCH: bench } = apart

/** Pixels to the side, where a street lamp would be in the way of it. */
const ASIDE: Partial<Record<string, number>> = { 'kerb-flats': -12 }

function leftOut({ id, at }: typeof doors[number]): Sprite {
  return {
    name: id,
    x: middleOf(at, 28) + (ASIDE[id] ?? 0),
    feet: feetAt(at[1]!) + OUT,
    looks: (look) => {
      const [thing, frame] = look.split('/') as [string, string]
      return paintLeftOut(thing, Number(frame))
    },
    now: (moment) => {
      const thing = kerb.doorOnDay(moment.save.day).id === id ? kerb.onTheKerb(moment.save) : null
      return thing && `${thing.id}/${takeTurns(moment, 4, 0.7) === 3 ? 1 : 0}`
    },
  }
}

const theSkip: Sprite = {
  name: skip.id,
  x: middleOf(skip.at, 38),
  feet: feetAt(skip.at[1]!) + OUT,
  looks: look => paintSkip(look === 'empty' ? null : look),
  now: ({ save }) => kerb.isSkipHere(save) ? kerb.inTheSkip(save)?.id ?? 'empty' : null,
}

function onIt(save: Save): string {
  const [thing] = kerb.onTheBench(save)
  return `${thing?.id ?? ''}/${save.apart.off.length > 0 ? 1 : 0}/${levelOf(save.apart.jar)}/${isTinHere(save) ? 1 : 0}`
}
const theBench: Sprite = {
  name: bench.id,
  x: middleOf(bench.at, 34),
  // Less a pixel, so that somebody standing at it is in front.
  feet: feetAt(bench.at[1]!) - 1,
  looks: (look) => {
    const [thing, isBegun, level, hasTin] = look.split('/') as [string, string, string, string]
    return paintWorkbench(thing || null, isBegun === '1', Number(level), hasTin === '1')
  },
  now: ({ save }) => kerb.isBenchUp(save) ? onIt(save) : null,
}

function spritesIn(id: RoomId): Sprite[] {
  return [...doors.filter(({ room }) => room === id).map(leftOut), ...skip.room === id ? [theSkip] : [], ...bench.room === id ? [theBench] : []]
}

/** The same places, with what kerb day leaves in them. */
export function withKerbSprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  return Object.fromEntries(Object.entries(places).map(([id, place]) => {
    const own = spritesIn(id as RoomId)
    return [id, own.length > 0 ? { ...place, sprites: [...place.sprites, ...own] } : place]
  })) as Record<RoomId, Place>
}
