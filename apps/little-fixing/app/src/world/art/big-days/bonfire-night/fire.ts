import type { Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { NightShown } from './night'
import { addLight, byPixel, dotAt, paintGlow, rgbOf } from '../../kit/glow'
import { stones } from '../../kit/shapes'
import { box, picture, PLUM, scatter, shade } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'
import { paintGuy, paintHat, paintSky, PERSON_TALL } from './night'

/** The end of it: a bonfire on the quay with everybody round it, and somebody standing there in a very good hat. */

/** From the edge of a flame to the middle of it. */
const FLAMES = ['#5A1F34', '#A8323A', '#E0562F', '#F58A2E', '#FFBF48', '#FFE792', '#FFF9DA'].map(rgbOf)

/** Something that goes up and down smoothly and never twice the same, from the four corners of the square it is in. */
function drift(x: number, y: number, salt: number): number {
  const [left, top] = [Math.floor(x), Math.floor(y)]
  const ease = (part: number) => part * part * (3 - 2 * part)
  const [across, down] = [ease(x - left), ease(y - top)]
  const at = (right: number, below: number) => scatter(left + right, top + below, salt)
  const above = at(0, 0) + (at(1, 0) - at(0, 0)) * across
  const under = at(0, 1) + (at(1, 1) - at(0, 1)) * across
  return above + (under - above) * down
}

/** The flames, at so many seconds. They only ever climb, and no part of them comes and goes more than a couple of times a second. */
export function paintFlames(image: ImageData, seconds: number) {
  const { width, height, data } = image
  for (let y = 0; y < height; y++) {
    const up = 1 - y / height
    const half = width / 2 * (0.98 - up * 0.3)
    for (let x = 0; x < width; x++) {
      const side = Math.abs(x + 0.5 - width / 2) / half
      const tongues = drift(x * 0.16, y * 0.045 + seconds * 1.15, 951) * 0.7 + drift(x * 0.31 + 40, y * 0.1 + seconds * 1.9, 952) * 0.3
      // Three tongues of it, the middle one the tallest.
      const heat = (1 - side ** 2.4) * 0.86 - up * 1.35 + tongues * 1.35 - 0.42 + 0.12 * Math.cos(side * Math.PI * 2.2)
      const level = Math.floor(heat * FLAMES.length + dotAt(x, y) - 0.5)
      const into = (y * width + x) * 4
      if (level < 0) {
        data[into + 3] = 0
        continue
      }
      const [red, green, blue] = FLAMES[Math.min(FLAMES.length - 1, level)]!
      data[into] = red
      data[into + 1] = green
      data[into + 2] = blue
      data[into + 3] = 255
    }
  }
}

/** Branches, a pallet, half a chair and a lot of catalogues, with the fire well into them. */
function pile(brush: Brush, x: number, feet: number, wide: number, isLit: boolean) {
  const tall = Math.round(wide * 0.36)
  shade(brush, x - wide / 2 - 4, feet - 4, wide + 8, 8, 0.4)
  for (let stick = 0; stick < 11; stick++) {
    const lean = (stick - 5) / 5
    const foot = x + lean * wide * 0.5
    for (let step = 0; step < tall; step++) {
      const along = Math.round(foot - lean * step * (wide * 0.34 / tall) + (stick % 2 === 0 ? 1 : -1) * step * 0.22)
      box(brush, PLUM, along - 1, feet - step, 4, 1)
      box(brush, step < 3 && isLit ? '#FF9E58' : stick % 3 === 0 ? '#5B3426' : '#7A4A33', along, feet - step, 2, 1)
    }
  }
  if (isLit)
    box(brush, '#FFBF48', Math.round(x - wide * 0.3), feet - 2, Math.round(wide * 0.6), 2)
}

export interface FireShown extends NightShown {
  /** Everybody else who is there. */
  who: readonly Who[]
  /** Whoever has just taken the hat off him, and whose hat it is. */
  keeper: Who
  hat: 'printed' | 'straw'
  /** Not until somebody has gone and got the hat. Before that he is sitting on top of it all, looking his best. */
  isLit: boolean
}

interface Place { who: Who | 'you', x: number, y: number, facing: 'up' | 'down' | 'left' | 'right' }

/** Round it, not in a row: some behind it with their faces lit, some at each side, and you in front with your back to us. */
function placesRound({ who, keeper, isLit }: FireShown, width: number, ground: number, height: number, fire: number): Place[] {
  const middle = Math.round(width / 2)
  const others = who.filter(one => one !== keeper)
  const places: Place[] = [{ who: keeper, x: middle - Math.round(fire / 2) - (isLit ? 15 : 4), y: height - 12, facing: isLit ? 'down' : 'right' }, { who: 'you', x: middle + Math.round(fire / 2) + 8, y: height - 6, facing: 'left' }]
  const behind = Math.floor((width - 6) / 14)
  for (let index = 0; index < behind && others.length > 0; index++) {
    const x = Math.round((index + 0.5) * width / behind)
    // Nobody is right behind it, where they would only be hidden.
    if (Math.abs(x - middle) > 13)
      places.push({ who: others.shift()!, x, y: ground + Math.round((height - ground) * 0.12) + 6 + index % 2 * 3, facing: 'down' })
  }
  for (const side of [-1, 1]) {
    for (let at = middle + side * (fire / 2 + (side < 0 ? 31 : 24)); at > 6 && at < width - 6 && others.length > 0; at += side * 14)
      places.push({ who: others.shift()!, x: Math.round(at), y: Math.round(height - (height - ground) * 0.24 + Math.abs(at - middle) / width * 12), facing: side < 0 ? 'right' : 'left' })
  }
  return places.sort((one, other) => one.y - other.y)
}

function setUp(width: number, height: number, shown: FireShown) {
  const horizon = Math.round(height * (height < 140 ? 0.34 : 0.46))
  const ground = horizon + Math.round(height * 0.09)
  const fire = Math.round(Math.min(width * 0.44, height * 0.46, 92))
  const middle = Math.round(width / 2)
  const feet = Math.min(height - 10, ground + Math.round((height - ground) * 0.7))
  const places = placesRound(shown, width, ground, height, fire)

  /** Everything the fire shines on, the nearer the brighter, in the dark steps it is all painted in. */
  const scene = picture(width, height, (brush) => {
    box(brush, '#7C84D0', 0, horizon, width, ground - horizon)
    stones(brush, 0, ground, width, height - ground, { width: 18, height: 8 }, { gap: '#5A5280', faces: ['#A79CC0', '#B2A8C8', '#9C92B6'], light: '#C8BEDA' }, 6)
    const put = ({ who, x, y, facing }: Place) => {
      const { stand } = (who === 'you' ? paintPlayer() : paintPerson(who))[facing]
      shade(brush, x - 6, y - 2, 12, 3, 0.35)
      brush.drawImage(stand, x - 7, y - PERSON_TALL)
      if (shown.isLit && who === shown.keeper && shown.hat === 'printed')
        brush.drawImage(paintHat('printed'), x - 9, y - PERSON_TALL - 7)
    }
    places.filter(({ y }) => y <= feet).forEach(put)
    pile(brush, middle, feet, fire, shown.isLit)
    if (!shown.isLit)
      brush.drawImage(paintGuy(shown.hat), middle - 15, feet - Math.round(fire * 0.3) - 34)
    places.filter(({ y }) => y > feet).forEach(put)
    const dark = byPixel(width, height - horizon, (x, y) => {
      const far = Math.hypot((x - middle) / (width * 0.62), (y + horizon - feet + 10) / (height * 0.5))
      const near = Math.max(0, Math.floor((1 - far) * 6 + dotAt(x, y)) / 6) * (shown.isLit ? 1 : 0.6)
      return [40 + near * 215, 30 + near * 165, 78 + near * 34, 255]
    })
    brush.globalCompositeOperation = 'multiply'
    brush.drawImage(dark, 0, horizon)
    brush.globalCompositeOperation = 'source-over'
    brush.drawImage(paintSky(width, horizon, shown, true), 0, 0)
  })

  const tall = Math.round(fire * 1.5)
  const flames = picture(Math.round(fire * 0.86), tall, () => {})
  const brush = flames.getContext('2d')
  return {
    scene,
    flames,
    image: brush ? brush.createImageData(flames.width, tall) : null,
    at: { x: middle - Math.round(flames.width / 2), y: feet - tall - 4 },
    heart: { x: middle, y: feet - tall * 0.36 },
    glow: paintGlow(Math.round(fire * 1.35), Math.round(fire * 1.3), '#FF9E48', 0.62),
  }
}

/** Sparks that have had enough and are going home. */
function embers(brush: Brush, { x, y }: { x: number, y: number }, tall: number, seconds: number) {
  for (let ember = 0; ember < 12; ember++) {
    const lasts = 2.6 + scatter(ember, 1, 961) * 2
    const time = seconds / lasts + scatter(ember, 2, 961)
    const [through, turn] = [time % 1, Math.floor(time)]
    const across = (scatter(ember, turn, 962) - 0.5) * tall * 0.5 + Math.sin(through * 5 + ember) * 5
    brush.globalAlpha = Math.min(1, through * 6) * (1 - through)
    box(brush, ember % 3 === 0 ? '#FFE792' : '#F58A2E', Math.round(x + across), Math.round(y - tall * 0.5 - through * tall * 1.1), 1, 1)
  }
  brush.globalAlpha = 1
}

export function createFire(shown: FireShown) {
  let kept: { width: number, height: number, up: ReturnType<typeof setUp> } | null = null
  return (brush: Brush, { width, height }: { width: number, height: number }, seconds: number, isCalm: boolean) => {
    if (kept?.width !== width || kept.height !== height)
      kept = { width, height, up: setUp(width, height, shown) }
    const { scene, flames, image, at, heart, glow } = kept.up
    const clock = isCalm ? 0 : seconds
    brush.drawImage(scene, 0, 0)
    // It breathes, once in five seconds or so. A real one flickers, and this one does not.
    addLight(brush, glow, heart.x, heart.y, shown.isLit ? 0.84 + 0.1 * Math.sin(clock * 1.3) : 0.16)
    if (!shown.isLit)
      return
    if (image) {
      paintFlames(image, clock)
      flames.getContext('2d')?.putImageData(image, 0, 0)
      brush.drawImage(flames, at.x, at.y)
    }
    if (!isCalm)
      embers(brush, heart, flames.height, seconds)
  }
}
