import type { PhotoCar, PhotoCell, PhotoLength, PhotoWidth } from '../src'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { bandPlates, carFromPhoto, compileVehicle, findAssemblies, fitsSpawn, getDefinition, PHOTO_CAR, placeAxles, SCORED, solidCells, strengthReport, wheelFor, WINDOW_COLOUR } from '../src'

const COLOURS: Record<string, string> = { r: 'red', w: 'white', k: 'black', b: 'blue', g: WINDOW_COLOUR }

/** A car drawn in letters, top row first, front on the left. `/` is a square the outline cuts through. */
function drawn(picture: string, more: Partial<PhotoCar> = {}): PhotoCar {
  const lines = picture.split('\n').map(line => line.trimEnd()).filter(line => line.trim()).reverse()
  const indent = Math.min(...lines.map(line => line.length - line.trimStart().length))
  const cell = (letter: string): PhotoCell | null => letter === ' ' || letter === '.' ? null : letter === '/' ? { colour: 'red', cover: 0.5 } : { colour: COLOURS[letter]!, cover: 1 }
  const bands = lines.map(line => [...line.slice(indent)].map(cell))
  const length = bands[0]!.length as PhotoLength
  return { length, bands, ...placeAxles(2, length - 3, length), width: 4, wheels: { front: 'wheel_road', rear: 'wheel_road', colour: 'chrome' }, ...more }
}
const build = (photo: PhotoCar) => carFromPhoto(photo, { name: 'Photo car', now: 0, random: () => 0.5 })

const HATCHBACK = `
  ....rrrrr...
  .../ggkgg/..
  rrrrrrrrrrrr
  wwwwwwwwwwww
  rrrrrrrrrrrr
`

/** What must be true of any car, whatever was in the picture. */
function expectSound(photo: PhotoCar) {
  const car = build(photo)
  const filled = new Set<string>()
  for (const piece of car.instances) {
    const definition = getDefinition(piece.defId)
    expect(definition, piece.defId).toBeDefined()
    for (const cell of solidCells(piece, definition!)) {
      expect(filled.has(cell.join()), `${piece.defId} at ${piece.pos} is inside another piece`).toBe(false)
      filled.add(cell.join())
    }
  }
  expect(findAssemblies(car.instances, getDefinition)).toHaveLength(1)
  const compiled = compileVehicle(car, getDefinition)
  expect(compiled.ok).toBe(true)
  if (compiled.ok) {
    expect(compiled.vehicle.wheels).toHaveLength(4)
    expect(compiled.vehicle.wheels.filter(wheel => wheel.steer)).toHaveLength(2)
    expect(compiled.warnings.map(warning => warning.code)).not.toContain('rubbing')
    for (const challenge of SCORED)
      expect(fitsSpawn(compiled.vehicle, challenge), `${challenge.id} ${JSON.stringify(compiled.vehicle.dimensions)}`).toBe(true)
  }
  return car
}

describe('a car from a photo', () => {
  it('is a sound car that drives, with the colours of the picture', () => {
    const car = expectSound(drawn(HATCHBACK))
    const colours = new Set(car.instances.map(piece => piece.colour))
    for (const colour of ['red', 'white', 'black', WINDOW_COLOUR])
      expect(colours).toContain(colour)
  })

  it('makes slopes where the outline slopes, facing the right way', () => {
    const car = build(drawn(HATCHBACK))
    const slopes = car.instances.filter(piece => piece.defId.startsWith('slope'))
    expect(slopes.map(({ yaw }) => yaw).sort()).toEqual([0, 2])
  })

  it('makes a window where you can see through the middle, and leaves the space under a wing open', () => {
    const car = expectSound(drawn(`
      rrr......rrr
      r.r.........
      rrr.........
      rrrrrrrrrrrr
      rrrrrrrrrrrr
    `))
    const at = (band: number, z: number) => car.instances.filter(piece => [...solidCells(piece, getDefinition(piece.defId)!)].some(cell => cell[1] === bandPlates(band).from && cell[2] === z))
    expect(at(3, 1).map(piece => piece.colour)).toEqual([WINDOW_COLOUR, WINDOW_COLOUR])
    // The wing at the back is stood on legs, not left out and not walled in.
    expect(at(4, 10).length).toBeGreaterThan(0)
    expect(at(3, 11)).toHaveLength(0)
    expect(at(3, 9).every(piece => piece.defId === 'brick_1x1')).toBe(true)
  })

  it('holds together: no weaker than a plain starter', () => {
    for (const width of [2, 4, 6] as const)
      expect(strengthReport(build(drawn(HATCHBACK, { width })), getDefinition).stars, `${width} wide`).toBeGreaterThanOrEqual(3)
  })

  it('always gives the same car for the same picture', () => {
    expect(build(drawn(HATCHBACK))).toEqual(build(drawn(HATCHBACK)))
  })

  it.each([2, 4, 6] as const)('is sound whatever is in the picture, %i studs wide', (width: PhotoWidth) => {
    for (let seed = 1; seed <= 60; seed++) {
      const random = createRng(seed * 7 + width).next
      const length: PhotoLength = random() < 0.5 ? 8 : 12
      const height = 1 + Math.floor(random() * PHOTO_CAR.maxBands)
      const names = Object.values(COLOURS)
      // Mostly car low down and mostly not high up, with holes and half-full squares everywhere.
      const bands = Array.from({ length: height }, (_, band) => Array.from({ length }, () => random() < 0.95 - band * 0.09 ? { colour: names[Math.floor(random() * names.length)]!, cover: random() < 0.6 ? 1 : random() } : null))
      const axles = placeAxles(random() * length, random() * length, length)
      const wheel = wheelFor(0.05 + random() * 0.2, random() < 0.4)
      expectSound({ length, bands, ...axles, width, wheels: { front: wheel, rear: wheel, colour: 'grey' } })
    }
  })

  it('still makes something that drives out of an empty picture', () => {
    expectSound({ length: 12, bands: [], frontAxle: 1, rearAxle: 8, width: 4, wheels: { front: 'wheel_road', rear: 'wheel_road', colour: 'grey' } })
  })
})

describe('reading the wheels', () => {
  it('keeps the axles apart and on the car', () => {
    expect(placeAxles(2.2, 9.4, 12)).toEqual({ frontAxle: 2, rearAxle: 9 })
    expect(placeAxles(9.4, 2.2, 12)).toEqual({ frontAxle: 2, rearAxle: 9 })
    expect(placeAxles(-3, 40, 12)).toEqual({ frontAxle: 0, rearAxle: 11 })
    expect(placeAxles(11, 11, 12)).toEqual({ frontAxle: 7, rearAxle: 11 })
  })

  it('picks the wheel nearest in size', () => {
    expect(wheelFor(0.14, false)).toBe('wheel_road')
    expect(wheelFor(0.19, true)).toBe('wheel_offroad')
    expect(wheelFor(0.5, true)).toBe('wheel_monster')
  })
})
