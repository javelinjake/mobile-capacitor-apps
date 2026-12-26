import type { eggGame, RoomId, Save, Who } from '@ld/little-fixing-core'
import type { ArtSize } from '../BigDayPicture'
import type { Brush } from '@/world/art/paint'
import type { Look, Step } from '@/world/art/people'
import type { Moment, Sprite } from '@/world/places/types'
import { eggGame as game, lightAt, monthOf, village, whoIsIn } from '@ld/little-fixing-core'
import { EGG, paintEgg, paintHatOnEgg, paintPeeping } from '@/world/art/big-days/egg-hunt/eggs'
import { paintCorners, paintThought } from '@/world/art/big-days/egg-hunt/marks'
import { cornerOf, SPOTS } from '@/world/art/big-days/egg-hunt/where'
import { paintPerson, PERSON } from '@/world/art/people'
import { places } from '@/world/places'
import { onItsDay, setStill } from '@/world/still'

/** The real high street, and your own garden, with eggs in them that you can see and nobody else can. */

const TILE = 16
/** Where somebody’s feet are, in the middle of a tile. */
const feetOn = (at: { x: number, y: number }) => ({ x: at.x * TILE + 8, feet: at.y * TILE + 13 })
type HiddenEgg = eggGame.HiddenEgg
type Room = 'street' | 'garden'

/** Somebody looking for eggs, or standing next to one. */
export interface Looking {
  who: Who
  x: number
  feet: number
  facing: Look
  isWalking: boolean
  /** Over their head. */
  thinks: '!' | '?' | null
}

export interface StreetShown {
  room: Room
  /** What the picture is looking at. */
  at: { x: number, y: number }
  eggs: readonly HiddenEgg[]
  /** The place you are at, while you are hiding them, and the egg in your hand: it is shown where it would go. */
  here: string | null
  inHand: eggGame.EggKind | null
  /** Everywhere that there is room for another. */
  free: readonly string[]
  looking: Looking | null
  /** One that has just been found, and how far up it has gone, from 0 to 1. */
  won: { egg: HiddenEgg, along: number } | null
}

/** Seconds for one step, for somebody in a hurry. */
const STRIDE = 0.13
const SIZES = { here: 19, free: 11 }
const RISES = 16
/** Between somebody with their feet higher up the picture and somebody lower down, on the street and at home. */
const MIDDLE = { street: 240, garden: 180 }

/** For somebody who was nowhere to be seen, and turned up. */
const BY_THE_RUG = { x: 13, y: 17 }

const numberOf = (place: string) => game.PLACES.findIndex(({ id }) => id === place)
/** The middle of an egg, for looking at. */
export const middleOf = (place: string) => ({ x: SPOTS[place]!.x, y: cornerOf(SPOTS[place]!).y + 4 })

/** Where somebody was standing on the street before it was their turn, which is where they go back to. */
export const homeOf = (save: Save, who: Who) => feetOn(whoIsIn(village, save, 'street').find(one => one.who === who)?.at ?? BY_THE_RUG)

export function createStreetPainter(save: Save) {
  const light = lightAt(save.minute, monthOf(save.day))
  const lookers = game.seekersFor(save).map(({ who }) => who)
  let shown: StreetShown

  function eggSprites(room: Room): Sprite[] {
    return game.PLACES.filter(place => place.room === room && place.id !== 'fitz-hat').flatMap(({ id }): Sprite[] => {
      const spot = SPOTS[id]!
      const egg = () => shown.eggs.find(({ place }) => place === id)
      const looks = (look: string) => paintPeeping(look as eggGame.EggKind, numberOf(id), spot.peeps ?? EGG.height)
      const at = { ...cornerOf(spot) }
      // Leans a little when somebody is standing next to it, so that you look at it as well.
      const isWatched = ({ now, isCalm }: Moment) => !isCalm && shown.looking?.thinks === '?' && Math.abs(shown.looking.x - spot.x) < 20 && Math.floor(now * 6) % 2 === 0
      return [
        { name: `egg-${id}`, x: at.x, feet: 0, layer: 'over', looks, now: () => egg()?.kind ?? null, at: moment => ({ x: isWatched(moment) ? 1 : 0, y: spot.feet }) },
        { name: `egg-in-hand-${id}`, x: at.x, feet: 0, layer: 'over', looks, now: () => shown.here === id && !egg() ? shown.inHand : null, alpha: ({ now, isCalm }) => isCalm ? 0.7 : 0.62 + Math.sin(now * 5) * 0.22, at: () => ({ x: 0, y: spot.feet }) },
      ]
    })
  }

  /** Fitz’s is under his hat, so he is the only one who is painted differently for having one. */
  function standing(who: Who, facing: string, hidden: string | null) {
    const person = paintPerson(who)[facing as Look].stand
    return hidden ? paintHatOnEgg(person, paintEgg(hidden as eggGame.EggKind, numberOf('fitz-hat'))) : person
  }

  function crowd(room: RoomId): Sprite[] {
    return whoIsIn(village, save, room).map(({ who, at, facing }): Sprite => {
      const { x, feet } = feetOn(at)
      return {
        name: `eggs-${who}`,
        x: x - PERSON.width / 2,
        feet,
        looks: look => standing(who, look.split(' ')[0]!, look.split(' ')[1] ?? null),
        now: () => {
          const { looking } = shown
          if (looking?.who === who)
            return null
          const hidden = who === 'Fitz' ? shown.eggs.find(({ place }) => place === 'fitz-hat')?.kind ?? (shown.here === 'fitz-hat' ? shown.inHand : null) : null
          // Whoever has still to look has their back to it all. Everybody else is watching.
          const turned = !looking || lookers.includes(who) ? facing : Math.abs(looking.x - x) < 16 ? facing : looking.x > x ? 'right' : 'left'
          return hidden ? `${turned} ${hidden}` : turned
        },
      }
    })
  }

  function lookingSprites(room: Room): Sprite[] {
    return [false, true].map((isLower): Sprite => ({
      name: `looking-${isLower}`,
      x: 0,
      feet: MIDDLE[room] + (isLower ? 54 : -50),
      looks: (look) => {
        const [who, facing, step] = look.split('/') as [Who, Look, Step]
        return paintPerson(who)[facing][step]
      },
      now: ({ now }) => {
        const { looking } = shown
        if (!looking || (looking.feet > MIDDLE[room]) !== isLower)
          return null
        return `${looking.who}/${looking.facing}/${looking.isWalking ? Math.floor(now / STRIDE) % 2 === 0 ? 'left' : 'right' : 'stand'}`
      },
      at: () => ({ x: Math.round(shown.looking!.x - PERSON.width / 2), y: Math.round(shown.looking!.feet) - MIDDLE[room] - (isLower ? 54 : -50) }),
    }))
  }

  const over = (name: string, looks: Sprite['looks'], now: () => string | null, at: () => { x: number, y: number }): Sprite => ({ name, x: 0, feet: 0, layer: 'over', looks, now, at })

  const paintRoom = (room: Room) => setStill({
    ...onItsDay(room, places[room], save),
    sprites: [
      ...onItsDay(room, places[room], save).sprites.filter(({ name }) => !name.startsWith('big-egg-hunt-left')),
      ...crowd(room),
      ...lookingSprites(room),
      ...game.PLACES.filter(place => place.room === room).map(({ id }) => over(`free-${id}`, { free: () => paintCorners(false) }, () => shown.free.includes(id) && shown.here !== id ? 'free' : null, () => ({ x: middleOf(id).x - Math.floor(SIZES.free / 2), y: middleOf(id).y + Math.ceil(SIZES.free / 2) }))),
      over('here', { here: () => paintCorners(true) }, () => shown.here ? 'here' : null, () => ({ x: middleOf(shown.here!).x - Math.floor(SIZES.here / 2), y: middleOf(shown.here!).y + Math.ceil(SIZES.here / 2) })),
      ...eggSprites(room),
      over('won', look => paintEgg(look.split(' ')[0] as eggGame.EggKind, Number(look.split(' ')[1])), () => shown.won && shown.won.along < 1 ? `${shown.won.egg.kind} ${numberOf(shown.won.egg.place)}` : null, () => {
        const { x, feet } = SPOTS[shown.won!.egg.place]!
        return { x: x - Math.floor(EGG.width / 2), y: Math.round(feet - RISES * Math.sin(shown.won!.along * Math.PI / 2)) }
      }),
      over('thinks', look => paintThought(look), () => shown.looking?.thinks ?? null, () => ({ x: Math.round(shown.looking!.x) - 6, y: Math.round(shown.looking!.feet) - PERSON.height })),
    ],
  }, light)

  const painted = new Map<Room, ReturnType<typeof setStill>>()

  return (brush: Brush, { width, height }: ArtSize, now: StreetShown, moment: Pick<Moment, 'now' | 'isCalm'>) => {
    shown = now
    const paint = painted.get(now.room) ?? paintRoom(now.room)
    painted.set(now.room, paint)
    const { x, y } = cornerIn(now.room, now.at, { width, height })
    const { x: left, y: top } = places[now.room].picture
    brush.save()
    brush.translate(left - x, top - y)
    paint(brush, { save, ...moment, lamps: light.lamps, you: { x: 0, y: 0 } })
    brush.restore()
  }
}

/** The top left corner of what there is room to see, looking at one point of a place without going over the edge of it. */
export function cornerIn(room: Room, at: { x: number, y: number }, { width, height }: ArtSize) {
  const { x, y, width: wide, height: tall } = places[room].picture
  return {
    x: Math.max(x, Math.min(x + wide - width, Math.round(at.x - width / 2))),
    y: Math.max(y, Math.min(y + tall - height, Math.round(at.y - height / 2))),
  }
}
