import type { Camera } from '@/features/ending/shots'
import { describe, expect, it } from 'vitest'
import { beamAt, boatAt, boatsAnswering, cameraAt, CLOSE, cornerOf, FAR_BOATS, glowAt, lampStep, pictureFor, ROUND_SECONDS, roundAt, SHOT, wordsRoom } from '@/features/ending/shots'
import { LAMP, SHORE, WINDOW } from '@/world/art/scenes/ending/places'

const AT_TOWER: Camera = { x: LAMP.x, y: 222, zoom: 1 }
const PHONE = { width: 195, height: 422 }
const MOVING = { from: AT_TOWER, view: PHONE, isCalm: false }
const STILL = { ...MOVING, isCalm: true }
/** Every phone, both ways up, and a tablet, in art pixels. */
const VIEWS = [[195, 422], [180, 320], [160, 284], [422, 195], [334, 188], [205, 295], [295, 205]].map(([width, height]) => ({ width: width!, height: height! }))
/** Ten times a second, for that long. */
const times = (seconds: number) => Array.from({ length: seconds * 10 }, (_, tenth) => tenth / 10)

describe('the ending\'s pictures', () => {
  it('go from the lens, to the shore, to the four of you at the rail', () => {
    // 1. Set up: every shot
    const shots = [0, 1, 2, 3, 4, 5, 6]

    // 2. Do one thing: ask what each one shows
    const pictures = shots.map(pictureFor)

    // 3. Check: three pictures, in that order
    expect(pictures).toEqual(['lens', 'shore', 'shore', 'shore', 'gallery', 'gallery', 'gallery'])
  })

  it('bring the lamp up a step at a time, and never down again', () => {
    // 1. Set up: the lens in the dark
    // 2. Do one thing: watch it for five seconds
    const steps = times(5).map(at => lampStep(SHOT.lens, at))

    // 3. Check: dark to start, all the way up by the end, and no flicker in between
    expect([steps[0], steps.at(-1)]).toEqual([0, 4])
    expect(steps).toEqual(steps.toSorted((a, b) => a - b))
  })

  it('never show past the edge of the painting on any phone', () => {
    // 1. Set up: every size of screen, and every place the camera goes
    const looks = VIEWS.flatMap(view => [SHOT.lighthouse, SHOT.village, SHOT.boats].flatMap(shot => times(12).map(at => ({ view, camera: cameraAt(shot, at, { ...MOVING, view }) }))))

    // 2. Do one thing: put the corner of each view where it goes
    const outside = looks.map(({ view, camera }) => ({ view, corner: cornerOf(camera, view) }))
      .filter(({ view, corner }) => corner.x < 0 || corner.y < 0 || corner.x + view.width > SHORE.wide || corner.y + view.height > SHORE.tall)

    // 3. Check: none of them hangs over
    expect(outside).toEqual([])
  })
})

describe('the ending\'s camera', () => {
  it('pulls back from the lamp until it is life size', () => {
    // 1. Set up: close up on the lamp
    const from = { ...AT_TOWER, zoom: CLOSE }

    // 2. Do one thing: watch the lighthouse for six seconds
    const zooms = times(6).map(at => cameraAt(SHOT.lighthouse, at, { ...MOVING, from }).zoom)

    // 3. Check: it starts where the lens left off, and only ever gets smaller
    expect([zooms[0], zooms.at(-1)]).toEqual([CLOSE, 1])
    expect(zooms).toEqual(zooms.toSorted((a, b) => b - a))
  })

  it('has all of the lamp on the screen as it pulls back, on every phone', () => {
    // 1. Set up: every size of screen
    // 2. Do one thing: see how far down each one the lamp is
    const above = VIEWS.map(view => LAMP.y - cornerOf(cameraAt(SHOT.lighthouse, 6, { ...MOVING, view }), view).y)

    // 3. Check: room for the lamp room and its hat above it, and none of it behind the words
    expect(Math.min(...above)).toBeGreaterThan(40)
    expect(Math.max(...above)).toBeLessThan(140)
  })

  it('stops with your own window in sight and clear of the words, on every phone', () => {
    // 1. Set up: the end of the light's journey over the village
    const camera = cameraAt(SHOT.village, 12, MOVING)

    // 2. Do one thing: see where the window is on each screen
    const hidden = VIEWS.filter((view) => {
      const corner = cornerOf(camera, view)
      const [x, y] = [WINDOW.x - corner.x, WINDOW.y - corner.y]
      return x < 10 || x > view.width - 10 || y < 10 || y > view.height - wordsRoom(view)
    })

    // 3. Check: it is on all of them
    expect(hidden).toEqual([])
  })

  it('cuts straight to each place when things should keep still', () => {
    // 1. Set up: less motion
    // 2. Do one thing: watch each shot of the shore
    const moves = [SHOT.lighthouse, SHOT.village, SHOT.boats].map(shot => new Set(times(12).map(at => JSON.stringify(cameraAt(shot, at, STILL)))).size)

    // 3. Check: one place each, and no zoom
    expect(moves).toEqual([1, 1, 1])
    expect(cameraAt(SHOT.lighthouse, 0, { ...STILL, from: { ...AT_TOWER, zoom: CLOSE } }).zoom).toBe(1)
  })
})

describe('the ending\'s light', () => {
  it('goes over the harbour, the pier and the allotments, and then your window, with the camera', () => {
    // 1. Set up: the shot of the village, and where each of them is along the shore
    const PLACES = { harbour: 604, pier: 478, allotments: 372, window: WINDOW.x }

    // 2. Do one thing: find when the light first reaches each, and how far off the camera is then
    const reached = Object.values(PLACES).map((x) => {
      const at = times(12).find(time => beamAt(SHOT.village, roundAt(SHOT.village, 5) + time, time)!.x <= x + 8)!
      return { at, off: Math.abs(cameraAt(SHOT.village, at, MOVING).x - x) }
    })

    // 3. Check: in that order, and always in the middle of the picture
    expect(reached.map(({ at }) => at)).toEqual(reached.map(({ at }) => at).toSorted((a, b) => a - b))
    expect(Math.max(...reached.map(({ off }) => off))).toBeLessThan(40)
  })

  it('never jumps, all the way round and into the next time', () => {
    // 1. Set up: a turn and a half, thirty times a second
    const moments = Array.from({ length: ROUND_SECONDS * 45 }, (_, frame) => beamAt(SHOT.boats, frame / 30, 60)!)

    // 2. Do one thing: measure the furthest it moves in one of them
    const furthest = Math.max(...moments.slice(1).map((beam, index) => Math.hypot(beam.x - moments[index]!.x, beam.y - moments[index]!.y)))

    // 3. Check: a step, not a flash
    expect(furthest).toBeLessThan(16)
  })

  it('comes up softly over the whole village, and stays, when things should keep still', () => {
    // 1. Set up: less motion
    // 2. Do one thing: watch it come up, and then the shots after
    const rising = times(4).map(at => glowAt(SHOT.lighthouse, at, true))
    const after = [SHOT.village, SHOT.boats].map(shot => glowAt(shot, 0, true))

    // 3. Check: from nothing, only ever up, and no change from one shot to the next. With motion it is not used at all
    expect(rising[0]).toBe(0)
    expect(rising).toEqual(rising.toSorted((a, b) => a - b))
    expect(after).toEqual([rising.at(-1), rising.at(-1)])
    expect(glowAt(SHOT.village, 5, false)).toBe(0)
  })
})

describe('the boats', () => {
  it('has the red one leave the quay for the dark', () => {
    // 1. Set up: down in the harbour
    // 2. Do one thing: watch the red boat for half a minute
    const xs = times(30).map(at => boatAt(SHOT.boats, at, false)!.x)

    // 3. Check: it starts alongside, and only ever goes out
    expect(xs[0]).toBe(596)
    expect(xs.at(-1)).toBeGreaterThan(800)
    expect(xs).toEqual(xs.toSorted((a, b) => a - b))
  })

  it('has the others answer one, then three, then a line of them, and none goes out again', () => {
    // 1. Set up: down in the harbour
    // 2. Do one thing: count the lights for half a minute
    const lights = times(30).map(at => boatsAnswering(SHOT.boats, at, false))

    // 3. Check: none, one, three and then more, up to all of them
    expect([...new Set(lights)].slice(0, 4)).toEqual([0, 1, 3, 4])
    expect(lights).toEqual(lights.toSorted((a, b) => a - b))
    expect(lights.at(-1)).toBe(FAR_BOATS.length)
  })

  it('are simply there when things should keep still', () => {
    // 1. Set up: less motion
    // 2. Do one thing: look at once, and again later
    const looks = [0, 9].map(at => ({ boat: boatAt(SHOT.boats, at, true), lights: boatsAnswering(SHOT.boats, at, true) }))

    // 3. Check: the same both times, with every light
    expect(looks[0]).toEqual(looks[1])
    expect(looks[0]!.lights).toBe(FAR_BOATS.length)
  })
})
