import type { bonfireGame, Who } from '@ld/little-fixing-core'
import type { Rgb } from '../../kit/glow'
import type { Brush } from '../../paint'
import type { Fireworks } from './fireworks'
import type { NightShown } from './night'
import { byPixel, dotAt } from '../../kit/glow'
import { box, picture, scatter } from '../../paint'
import { createFireworks, exposure, LASTS, moveOn } from './fireworks'
import { createGlow, develop, gather, overall } from './light'
import { linesFor, paintCrowd, paintSky, PERSON_TALL } from './night'

/** The show: ten fireworks over the sea, all of it again upside down in the water, and everybody lit up by it. */

type Kind = bonfireGame.Kind
type Colour = bonfireGame.Colour

/** One of the ten, and what colour it comes out. */
export interface Going { kind: Kind, colour: Colour, place: number }

export interface ShowSeen extends NightShown { who: readonly Who[] }

interface Puff { x: number, y: number, age: number, salt: number }
const PUFFS_LAST = 9
/** How bright the glow is round whatever is burning, and round all of it at once in a photograph. */
const SHINES = 2.6
const SHINES_STILL = 1.2
/** After one that only whistles, how long until people start to look at each other. */
const PUZZLED = 1.9
/** However fast somebody presses, the next one waits this long. It is most of what keeps this under three flashes in any second. */
export const APART = 0.7
/** How long your eyes take to find the stars again. */
const GETS_DARK = 3

/** A bit of smoke, which you only see when something else lights it. */
function paintPuff(salt: number) {
  return byPixel(46, 26, (x, y) => {
    const far = Math.hypot((x - 23) / 23, (y - 13) / 13) + (scatter(Math.floor(x / 5), Math.floor(y / 5), salt) - 0.5) * 0.5
    const level = Math.floor((1 - far) * 5 + dotAt(x, y)) / 5
    return level > 0 ? [150, 150, 190, Math.round(Math.min(1, level) * 120)] : null
  })
}

/** All of it for one size of picture. */
function setUp(width: number, height: number, seen: ShowSeen, isStill: boolean) {
  const { horizon, quay } = linesFor(height)
  const size = { width, height: horizon }
  const sheet = picture(width, horizon, () => {})
  const brush = sheet.getContext('2d')
  return {
    horizon,
    quay,
    sky: paintSky(width, horizon, seen),
    stars: paintSky(width, horizon, seen, true),
    crowd: paintCrowd(width, seen.who, 'up'),
    puzzled: paintCrowd(width, seen.who, 'sideways'),
    /** The sky with everything in it, which the water needs as well. */
    above: picture(width, horizon, () => {}),
    /** Where the light is worked out, and then the people with the light on them. */
    sheet,
    image: brush ? brush.createImageData(width, horizon) : null,
    lit: picture(width, PERSON_TALL + 8, () => {}),
    glow: createGlow(size),
    fireworks: createFireworks({ ...size, isStill }),
    puffs: [] as Puff[],
  }
}
type SetUp = ReturnType<typeof setUp>

/** `onUp` is told as each one really goes, for the sound of it. */
export function createShow(seen: ShowSeen, onUp: (kind: Kind) => void = () => {}) {
  const paintedPuffs = [931, 932, 933].map(paintPuff)
  let kept: { width: number, height: number, up: SetUp } | null = null
  let waiting: Going[] = []
  /** What there is a photograph of, when nothing is to move. */
  let shown: Going | null = null
  let last: number | null = null
  let sinceLit = Number.POSITIVE_INFINITY
  let latest: Kind | null = null
  let isLast = false
  let darkFor: number | null = null

  function setUpFor(width: number, height: number, isCalm: boolean): SetUp {
    if (kept?.width !== width || kept.height !== height)
      kept = { width, height, up: setUp(width, height, seen, isCalm) }
    return kept.up
  }

  /** Lays the light over the sky, and says how much of it there is to go round. */
  function lightUp(up: SetUp, fireworks: Fireworks, shines: number): Rgb {
    const { above, sheet, sky, stars, image, glow, puffs } = up
    const [brush, on] = [above.getContext('2d'), sheet.getContext('2d')]
    if (!brush || !on || !image)
      return [0, 0, 0]
    brush.drawImage(sky, 0, 0)
    if (darkFor !== null) {
      brush.globalAlpha = Math.min(1, darkFor / GETS_DARK)
      brush.drawImage(stars, 0, 0)
      brush.globalAlpha = 1
    }
    gather(glow, fireworks.lights, shines)
    const all = overall(glow)
    const level = Math.min(1, Math.max(...all) * 5)
    for (const { x, y, age, salt } of puffs) {
      const through = age / PUFFS_LAST
      brush.globalAlpha = Math.min(1, age * 1.5) * (1 - through) * (0.16 + level * 0.5)
      brush.drawImage(paintedPuffs[salt % 3]!, Math.round(x - 23 + age * 2.4), Math.round(y - 13 - age * 0.8))
    }
    brush.globalAlpha = 1
    develop(image, fireworks.lights, glow)
    on.putImageData(image, 0, 0)
    brush.globalCompositeOperation = 'lighter'
    brush.drawImage(sheet, 0, 0)
    brush.globalCompositeOperation = 'source-over'
    return all
  }

  /** The same again, upside down and a good deal shorter, and never still. */
  function water(brush: Brush, { above, horizon, quay }: SetUp, width: number, seconds: number) {
    const deep = quay + 12 - horizon
    const squashed = Math.min(3.2, horizon * 0.98 / deep)
    box(brush, '#0A0F30', 0, horizon, width, deep)
    brush.globalAlpha = 0.72
    for (let row = 0; row < deep; row++) {
      const from = Math.floor(horizon - 1 - row * squashed)
      const wanders = Math.sin(row * 0.9 - seconds * 1.7) * Math.min(4, 0.8 + row * 0.09) + Math.sin(row * 0.31 + seconds * 0.9)
      brush.drawImage(above, 0, Math.max(0, from), width, 1, Math.round(wanders), horizon + row, width, 1)
    }
    brush.globalAlpha = 1
    for (let index = 0; index < width / 5; index++) {
      const row = Math.floor(scatter(index, 4, 941) * deep)
      const drifts = Math.sin(seconds * 0.5 + index) * 3
      box(brush, index % 4 === 0 ? 'rgba(150, 164, 230, 0.26)' : 'rgba(6, 9, 32, 0.6)', Math.round(scatter(index, 5, 941) * width + drifts), horizon + row, 5 + Math.floor(row / 6) + (index % 3) * 2, 1)
    }
  }

  /** Everybody, nearly in the dark, and then as much of them as there is light for, in its own colour. */
  function people(brush: Brush, up: SetUp, width: number, [red, green, blue]: Rgb) {
    const crowd = latest === 'whistler' && sinceLit > PUZZLED ? up.puzzled : up.crowd
    const on = up.lit.getContext('2d')
    if (!on)
      return
    const top = up.quay
    // A little warmth at your backs, from the shops, and whatever there is in the sky.
    const lamp = (part: number, value: number) => Math.round(Math.min(255, 255 * (part + Math.min(1, value * 7) * 0.8)))
    on.globalCompositeOperation = 'copy'
    on.drawImage(crowd, 0, 0)
    on.globalCompositeOperation = 'multiply'
    box(on, `rgb(${lamp(0.24, red)}, ${lamp(0.21, green)}, ${lamp(0.36, blue)})`, 0, 0, width, up.lit.height)
    on.globalCompositeOperation = 'destination-in'
    on.drawImage(crowd, 0, 0)
    on.globalCompositeOperation = 'source-over'
    // They lean back a little, all together, when it opens.
    const leans = latest && latest !== 'whistler' && sinceLit > 0.95 && sinceLit < 1.6 ? 1 : 0
    brush.drawImage(up.lit, 0, top + leans)
  }

  function sendUp(up: SetUp, width: number, { kind, colour, place }: Going) {
    const { x, top } = up.fireworks.light(kind, colour, place)
    if (kind === 'rocket' || kind === 'willow' || kind === 'crackler')
      up.puffs.push({ x: x * width, y: top * up.horizon, age: -1, salt: place })
    latest = kind
    sinceLit = 0
    onUp(kind)
  }

  return {
    /** Sends one up, as soon as the last one has got out of the way. */
    light(going: Going) {
      waiting.push(going)
    },
    /** That was the last of them. Once it has come down the stars come back. */
    goDark() {
      isLast = true
    },
    paint(brush: Brush, { width, height }: { width: number, height: number }, seconds: number, isCalm: boolean) {
      const up = setUpFor(width, height, isCalm)
      const passed = last === null ? 0 : Math.max(0, seconds - last)
      last = seconds
      if (isCalm) {
        // One long look at each, with nothing moving in it, and nothing that comes and goes.
        const next = waiting.pop()
        waiting = []
        if (next) {
          shown = next
          latest = next.kind
          onUp(next.kind)
        }
        if (isLast && !next) {
          shown = null
          latest = null
          darkFor = GETS_DARK
        }
        const still = shown ? exposure({ width, height: up.horizon }, shown.kind, shown.colour, shown.place) : up.fireworks
        const all = lightUp(up, still, SHINES_STILL)
        sinceLit = PUZZLED + 1
        brush.drawImage(up.above, 0, 0)
        water(brush, up, width, 0)
        people(brush, up, width, all)
        return
      }
      sinceLit += passed
      if (waiting.length > 0 && sinceLit >= APART)
        sendUp(up, width, waiting.shift()!)
      if (isLast && waiting.length === 0 && up.fireworks.isDark()) {
        latest = null
        darkFor = (darkFor ?? 0) + passed
      }
      moveOn(up.fireworks, passed)
      up.puffs.forEach(puff => puff.age += passed)
      up.puffs = up.puffs.filter(({ age }) => age < PUFFS_LAST)
      const all = lightUp(up, up.fireworks, SHINES)
      brush.drawImage(up.above, 0, 0)
      water(brush, up, width, seconds)
      people(brush, up, width, all)
    },
  }
}

export type Show = ReturnType<typeof createShow>
export { LASTS }
