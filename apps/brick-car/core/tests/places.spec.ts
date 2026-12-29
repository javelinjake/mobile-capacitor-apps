import type { StaticBox, Vec3 } from '../src'
import { describe, expect, it } from 'vitest'
import { CHALLENGES, courseLength, crossesGate, ENVIRONMENT_DEFINITIONS, getChallenge, gridSpot, insideRoom, LOUNGE_COURSE, MODEL_SIZES, photoDirection, PLACES, raceGates, roomCorners, roomWalls, STREET_COURSE, traceCourse } from '../src'

/** Is a point inside a turned box? */
function insideBox(point: Vec3, { centre, half, rotation = [0, 0, 0, 1] }: StaticBox) {
  const [x, y, z, w] = [-rotation[0], -rotation[1], -rotation[2], rotation[3]]
  const v = [point[0] - centre[0], point[1] - centre[1], point[2] - centre[2]] as const
  const t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])] as const
  const local = [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]] as const
  return local.every((value, axis) => Math.abs(value) < half[axis]! - 1e-6)
}

describe('every place', () => {
  for (const id of PLACES) {
    const place = ENVIRONMENT_DEFINITIONS[id]
    const room = place.room!

    it(`${id}: the walls stand just outside the room, never in it`, () => {
      const corners = roomCorners(room)
      expect(insideRoom(room, room.at[0], room.at[1], 2)).toBe(true)
      for (const [index, wall] of roomWalls(room).entries()) {
        const [ax, az] = corners[index]!
        const [bx, bz] = corners[(index + 1) % corners.length]!
        expect(insideRoom(room, wall.centre[0], wall.centre[2]), `wall ${index}`).toBe(false)
        expect(Math.hypot(wall.centre[0] - (ax + bx) / 2, wall.centre[2] - (az + bz) / 2)).toBeCloseTo(0.5, 5)
      }
    })

    it(`${id}: everything on the floor is inside the room, and stands on it`, () => {
      for (const prop of place.props) {
        expect(insideRoom(room, prop.at[0], prop.at[2]), prop.id).toBe(true)
        expect(prop.model in MODEL_SIZES).toBe(true)
      }
      for (const thing of place.loose) {
        expect(insideRoom(room, thing.at[0], thing.at[2], 0.5), thing.id).toBe(true)
        expect(thing.at[1], thing.id).toBeGreaterThanOrEqual(thing.half[1] - 1e-9)
      }
      const ids = [...place.boxes, ...place.props, ...place.loose, ...place.lines].map(item => item.id)
      expect(new Set(ids.filter((item, index) => ids.indexOf(item) !== index)).size).toBeLessThanOrEqual(place.props.length)
    })

    it(`${id}: every start is in the room and clear of solid things and loose bricks`, () => {
      const starts = CHALLENGES.filter(challenge => challenge.environmentId === id).flatMap(challenge => [
        { name: challenge.id, at: challenge.start.ground },
        ...(challenge.race?.rivals ?? []).map((rival, index) => ({ name: `${challenge.id} rival ${index}`, at: rival.start.ground })),
      ])
      for (const { name, at } of starts) {
        expect(insideRoom(room, at[0], at[2], 1), name).toBe(true)
        for (const [dx, dz] of [[0, 0], [0.5, 0.6], [-0.5, 0.6], [0.5, -0.6], [-0.5, -0.6]] as const) {
          const point: Vec3 = [at[0] + dx, at[1] + 0.45, at[2] + dz]
          expect(place.boxes.filter(box => box.solid && insideBox(point, box)).map(box => box.id), name).toEqual([])
        }
        for (const thing of place.loose)
          expect(Math.hypot(thing.at[0] - at[0], thing.at[2] - at[2]), `${name} and ${thing.id}`).toBeGreaterThan(1.2)
      }
    })
  }

  it('keeps no two starting cars on top of each other', () => {
    for (const { id, start, race } of CHALLENGES.filter(challenge => challenge.race)) {
      const spots = [start, ...race!.rivals.map(rival => rival.start)].map(spot => spot.ground)
      spots.forEach((a, i) => spots.slice(i + 1).forEach(b => expect(Math.hypot(a[0] - b[0], a[2] - b[2]), id).toBeGreaterThan(1.3)))
    }
  })
})

describe('the race tracks', () => {
  for (const [id, course, name] of [['lounge', LOUNGE_COURSE, 'lounge_race'], ['street', STREET_COURSE, 'street_race']] as const) {
    const place = ENVIRONMENT_DEFINITIONS[id]
    const trace = traceCourse(course)

    it(`${id}: is clear from tape to tape, all the way round`, () => {
      for (const point of trace) {
        for (const side of [-0.5, -0.25, 0, 0.25, 0.5]) {
          const at: Vec3 = [point.x + point.dz * course.width * side, 0.2, point.z - point.dx * course.width * side]
          expect(insideRoom(place.room!, at[0], at[2], 0.3), `${at}`).toBe(true)
          expect(place.boxes.filter(box => box.solid && insideBox(at, box)).map(box => box.id), `${at}`).toEqual([])
          expect(place.loose.filter(thing => Math.hypot(thing.at[0] - at[0], thing.at[2] - at[2]) < Math.max(thing.half[0], thing.half[2])).map(thing => thing.id)).toEqual([])
        }
      }
    })

    it(`${id}: is evenly traced, and following it round passes every gate in turn`, () => {
      const total = courseLength(trace)
      expect(total).toBeGreaterThan(60)
      trace.forEach((point, index) => {
        const next = trace[(index + 1) % trace.length]!
        expect(Math.hypot(next.x - point.x, next.z - point.z)).toBeGreaterThan(0.7)
        expect(Math.hypot(next.x - point.x, next.z - point.z)).toBeLessThan(1.3)
        expect(Math.hypot(point.dx, point.dz)).toBeCloseTo(1, 6)
      })
      const { checkpoints, finish } = getChallenge(name)!
      const gates = [...checkpoints, finish!]
      const start = gridSpot(course, 3, 0).ground
      const path: Vec3[] = [start, ...Array.from({ length: trace.length * 2 + 2 }, (_, index) => {
        const point = trace[index % trace.length]!
        // A little past each point, as a car would be.
        return [point.x + point.dx * 0.1, 0, point.z + point.dz * 0.1] as const
      })]
      let next = 0
      path.slice(1).forEach((at, index) => {
        if (next < gates.length && crossesGate(path[index]!, at, gates[next]!))
          next++
      })
      expect(next).toBe(gates.length)
    })
  }

  it('has a gate for every part of every lap', () => {
    const { checkpoints, finish } = raceGates(LOUNGE_COURSE, 3, 4)
    expect(checkpoints).toHaveLength(3 * 3 + 2)
    expect(new Set(checkpoints.map(gate => gate.id)).size).toBe(checkpoints.length)
    expect(finish.centre).toEqual(checkpoints.find(gate => gate.id === 'lap-2')!.centre)
  })
})

describe('laying a photo round a room', () => {
  it('puts the part of the photo it faces along +z, and further across it to the right, which is -x', () => {
    const ahead = photoDirection({ facing: 90 }, 90, 0)
    expect(ahead[2]).toBeCloseTo(1)
    expect(photoDirection({ facing: 90 }, 180, 0)[0]).toBeCloseTo(-1)
    expect(photoDirection({ facing: 90 }, 90, 90)[1]).toBeCloseTo(1)
  })
})
