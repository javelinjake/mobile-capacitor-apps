import type { LayoutId } from '../src'
import { describe, expect, it } from 'vitest'
import { buildRoute, CIRCUITS, DEFAULT_BALANCE, floorsFor, HOUSE, HOUSE_LAYOUT_IDS, inspectRoute, LAYOUT_IDS, LAYOUTS, loop, pointAt, ROOMS, TRACK } from '../src'

describe('track', () => {
  for (const id of Object.keys(LAYOUTS) as LayoutId[]) {
    it(`keeps the ${id} route within every limit, checked every centimetre`, () => {
      const { room, route, other } = CIRCUITS[id]
      for (const way of other ? [route, other] : [route])
        expect(inspectRoute(buildRoute(way), ROOMS[room], floorsFor(id), TRACK)).toEqual([])
    })
  }

  it('lays every surface inside the lap, in order and never on top of another', () => {
    for (const { patches } of Object.values(CIRCUITS)) {
      patches.forEach((patch, index) => {
        expect(patch.from).toBeGreaterThanOrEqual(patches[index - 1]?.to ?? 0)
        expect(patch.to).toBeGreaterThan(patch.from)
        expect(patch.to).toBeLessThanOrEqual(1)
      })
    }
  })

  it('gives the study two ways round that share the start line, one much shorter with more bends', () => {
    const { route, other } = CIRCUITS.study
    const [long, short] = [buildRoute(route), buildRoute(other!)]
    expect(short.length).toBeLessThan(long.length * 0.9)
    expect(short.segments.filter(segment => segment.kind === 'arc').length).toBeGreaterThan(long.segments.filter(segment => segment.kind === 'arc').length)
    expect(Math.hypot(pointAt(short, 0).x - pointAt(long, 0).x, pointAt(short, 0).z - pointAt(long, 0).z)).toBeLessThan(0.15)
  })

  it('refuses a circuit whose bends do not fit between its corners', () => {
    const square = (radius: number) => [{ x: 0, z: 0 }, { x: 0, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 0 }].map(corner => ({ ...corner, radius }))
    expect(loop(square(0.4))).toHaveLength(4)
    expect(() => loop(square(0.6))).toThrow('overlap')
  })

  it('raises every circuit of the first room but the first, at bridge height over the crossing', () => {
    const heights = (id: LayoutId) => {
      const route = buildRoute(LAYOUTS[id])
      return Math.max(...Array.from({ length: 1000 }, (_, index) => pointAt(route, index * route.length / 1000).y))
    }
    expect(heights('bedroom')).toBe(0)
    expect(heights('flyover')).toBeCloseTo(0.14)
    expect(heights('desk')).toBeCloseTo(0.14)
    expect(heights('hallway')).toBeCloseTo(0.14)
  })

  it('wraps distances round the lap', () => {
    const route = buildRoute(LAYOUTS.bedroom)
    expect(pointAt(route, route.length + 0.5)).toEqual(pointAt(route, 0.5))
    expect(pointAt(route, -0.5)).toEqual(pointAt(route, route.length - 0.5))
  })

  it('has a circuit for every track in the balance, each in the first room longer than the last', () => {
    expect(DEFAULT_BALANCE.tracks.map(track => track.id)).toEqual(LAYOUT_IDS.slice(0, DEFAULT_BALANCE.tracks.length))
    const lengths = HOUSE_LAYOUT_IDS.map(id => buildRoute(LAYOUTS[id]).length)
    expect([...lengths].sort((x, y) => x - y)).toEqual(lengths)
  })

  it('catches a route that breaks the rules', () => {
    const tight = buildRoute({ ...LAYOUTS.bedroom, waypoints: LAYOUTS.bedroom.waypoints.map(point => ({ ...point, radius: 0.2 })) })
    expect(inspectRoute(tight, HOUSE, floorsFor('bedroom'), TRACK).map(problem => problem.rule)).toContain('radius')
    const flat = buildRoute({ ...LAYOUTS.flyover, rises: [] })
    expect(inspectRoute(flat, HOUSE, floorsFor('flyover'), TRACK).map(problem => problem.rule)).toContain('crossing')
    const hallway = buildRoute(LAYOUTS.hallway)
    expect(inspectRoute(hallway, HOUSE, floorsFor('bedroom'), TRACK).map(problem => problem.rule)).toContain('floor')
    const steep = buildRoute({ ...LAYOUTS.flyover, rises: [{ at: 'cross-over', height: 0.14, plateau: 0.28, ramp: 0.3 }] })
    expect(inspectRoute(steep, HOUSE, floorsFor('flyover'), TRACK).map(problem => problem.rule)).toContain('grade')
    const oval = buildRoute(LAYOUTS.bedroom)
    expect(inspectRoute(oval, HOUSE, floorsFor('bedroom'), { ...TRACK, laneOffset: 0.12 }).map(problem => problem.rule)).toContain('rail')
    const toyBox = { id: 'toy-box', x0: 1.8, x1: 2.1, z0: 2.8, z1: 3.1, y0: 0, y1: 0.3 }
    expect(inspectRoute(oval, { obstacles: [...HOUSE.obstacles, toyBox] }, floorsFor('bedroom'), TRACK)).toContainEqual(expect.objectContaining({ rule: 'obstacle' }))
  })

  it('runs the bedroom oval under the bed', () => {
    const route = buildRoute(LAYOUTS.bedroom)
    const bed = HOUSE.obstacles.find(box => box.id === 'bed')!
    const under = Array.from({ length: 700 }, (_, index) => pointAt(route, index * route.length / 700))
      .filter(point => point.x > bed.x0 && point.x < bed.x1 && point.z > bed.z0 && point.z < bed.z1)
    expect(under.length).toBeGreaterThan(30)
  })
})
