import { PLACES } from './places'

export interface Town { id: string, name: string, lat: number, lon: number }

function readPlace(place: string): Town {
  const [, name, lat, lon] = /^(.+?) (-?[\d.]+) (-?[\d.]+)$/.exec(place.trim())!
  return { id: name!.toLowerCase().replaceAll(' ', '-'), name: name!, lat: Number(lat), lon: Number(lon) }
}

/** In the order of the alphabet, for picking from. */
export const TOWNS: readonly Town[] = PLACES.trim().split(/[|\n]/).map(readPlace).sort((a, b) => a.name.localeCompare(b.name))

const byId = new Map(TOWNS.map(town => [town.id, town]))
export const townById = (id: string | null | undefined) => id ? byId.get(id) : undefined
export const isTownId = (value: unknown): value is string => typeof value === 'string' && byId.has(value)

/** What a jar says when its town is off. */
export const SOMEWHERE = 'Somewhere'
export const townName = (id: string | null | undefined) => townById(id)?.name ?? SOMEWHERE

const EARTH = 6371
const radians = (degrees: number) => degrees * Math.PI / 180

/** Kilometres between two towns, as the crow flies. */
export function howFar(a: Town, b: Town): number {
  const up = Math.sin(radians(b.lat - a.lat) / 2) ** 2
  const along = Math.sin(radians(b.lon - a.lon) / 2) ** 2
  return 2 * EARTH * Math.asin(Math.sqrt(up + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * along))
}
