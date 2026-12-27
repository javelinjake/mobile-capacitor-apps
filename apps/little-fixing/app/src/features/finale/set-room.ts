import type { RoomId, Save } from '@ld/little-fixing-core'
import type { DrawFinale, FinaleMoment, View } from './types'
import type { Look, Person } from '@/world/art/people'
import type { Moment, Place, Sprite } from '@/world/places/types'
import { lightAt, monthOf } from '@ld/little-fixing-core'
import { paintPerson, paintPlayer } from '@/world/art/people'
import { onItsDay, setStill } from '@/world/still'
import { wordsRoom } from './types'

/** A village’s real rooms, for its last scene: one of them as it is at this minute, with somewhere to look and somebody in it. */

/** Paints a thing the first time it is wanted, and keeps it for as long as the film. */
export function once<Thing>(paint: () => Thing): () => Thing {
  let kept: Thing | undefined
  return () => kept ??= paint()
}

/** Slow to start and slow to stop. */
export function ease(part: number) {
  const inside = Math.max(0, Math.min(1, part))
  return inside * inside * (3 - 2 * inside)
}

export interface Spot { x: number, feet: number }

export interface RoomShot {
  /** Where to look, and where to have got to after so many seconds: three, if it does not say. */
  from: Spot
  to?: Spot
  takes?: number
  /** Anybody who has been put there for this. */
  people?: Sprite[]
  /** Whatever else is different about this moment, while this is said. */
  with?: (moment: FinaleMoment) => Partial<Moment>
}

type Name = Parameters<typeof paintPerson>[0] | null

/** Somebody standing there, or you. */
export function somebody(name: string, who: Name, way: Look, { x, feet }: Spot, at?: Sprite['at']): Sprite {
  const person = once((): Person => who ? paintPerson(who) : paintPlayer())
  return { name, x, feet, looks: { stand: () => person()[way].stand, blink: () => person()[way].blink }, now: ({ now, isCalm }) => !isCalm && way !== 'up' && (now + x) % 3.1 < 0.16 ? 'blink' : 'stand', at }
}

/** The top left of what is on screen, with this spot in the middle of it and clear of the words. A room smaller than the screen is in the middle of that. */
function lookingAt(view: View, { picture: { x, y, width, height } }: Place, { x: middle, feet }: Spot) {
  const seen = view.height - wordsRoom(view)
  const inside = (at: number, from: number, room: number, screen: number) => room <= screen ? from - Math.round((screen - room) / 2) : Math.max(from, Math.min(from + room - screen, at))
  return { x: inside(middle - view.width / 2, x, width, view.width), y: height <= seen ? y - Math.round((seen - height) / 2) : Math.max(y, Math.min(y + height - seen, feet - seen * 0.68)) }
}

/** The room on the day of this save. Whatever month it is, it is that month here too. */
export function setRoom(view: View, save: Save, room: RoomId, drawn: Place, { from, to = from, takes = 3, people = [], with: different }: RoomShot): DrawFinale {
  const light = lightAt(save.minute, monthOf(save.day))
  const place = onItsDay(room, drawn, save)
  const paint = once(() => setStill({ ...place, sprites: [...place.sprites, ...people] }, light))
  const [start, end] = [lookingAt(view, place, from), lookingAt(view, place, to)]
  return (brush, moment) => {
    const { since, now, isCalm } = moment
    const part = isCalm ? 1 : ease((since - 0.3) / takes)
    brush.save()
    brush.translate(-Math.round(start.x + (end.x - start.x) * part - place.picture.x), -Math.round(start.y + (end.y - start.y) * part - place.picture.y))
    paint()(brush, { save, now, isCalm, lamps: light.lamps, you: { x: 0, y: 0 }, ...different?.(moment) })
    brush.restore()
  }
}
