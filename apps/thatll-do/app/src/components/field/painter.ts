import type { Field, Flock } from '@ld/thatll-do-core'
import type { Room, View } from './view'
import type { Coat } from '@/config/theme.config'
import { carSize, FLOCK } from '@ld/thatll-do-core'
import { PAINT, WOOL } from '@/config/theme.config'
import { paintGround, paintShutGate } from './ground'
import { DOG_SHADOW, dogShape, SHEEP_REACH, SHEEP_SIZE, sheepShape } from './shapes'
import { viewOf } from './view'

type Pen = CanvasRenderingContext2D

/** Pictures of each kind of sheep, one for every fifteen degrees. */
const TURNS = 24
const FULL_TURN = Math.PI * 2
/** How quickly a sheep's picture turns to where it is going. Any quicker and a packed flock twitches. */
const TURN_RATE = 12
/** A sheep, or the dog, that is slower than this keeps facing the way it was. In field units a second. */
const SHEEP_STILL = 3
const DOG_STILL = 8

export interface Look {
  coat: Coat
  /** Dark edges, easier to spot on grass. */
  outline: boolean
  /** A ring round the dog, at the distance where sheep panic. */
  ring: boolean
}

export interface Moment {
  /** Seconds since the last one. 0 for a picture that does not move. */
  seconds: number
  /** 0 is day, 1 is as dark as it gets. */
  dusk: number
  /** The gate has been shut behind the last of them. */
  isShut?: boolean
  /** How much closer the camera is than usual: 0 is where it belongs. */
  closer?: number
  /** Pixels to move the picture by, when they scatter. */
  shake?: { x: number, y: number }
}

export interface Painter {
  /** Fits the field to the screen. Call it when the screen, or the field, changes. */
  resize: (room: Room, pixels: number) => void
  /** Another field, or the same one again. */
  show: (field: Field, flock: Flock) => void
  setLook: (look: Look) => void
  paint: (moment: Moment) => void
  view: () => View | null
}

/** How sharp a canvas is drawn. More than two dots to a pixel costs a lot and shows nothing. */
export const dotsPerPixel = () => Math.min(2, window.devicePixelRatio || 1)

function hiddenCanvas(width: number, height: number): [HTMLCanvasElement, Pen] {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return [canvas, canvas.getContext('2d')!]
}

/** One picture of a sheep for every way it can face. */
function drawSheepPictures(kind: number, size: number, isOutlined: boolean): HTMLCanvasElement[] {
  const across = 2 * (SHEEP_REACH * SHEEP_SIZE[kind] * size + 2)
  return Array.from({ length: TURNS }, (_, turn) => {
    const [canvas, pen] = hiddenCanvas(across, across)
    pen.setTransform(size, 0, 0, size, canvas.width / 2, canvas.height / 2)
    const { blobs, horns } = sheepShape(kind, turn / TURNS * FULL_TURN, {
      edge: isOutlined ? 2 : 1,
      edgeFill: isOutlined ? WOOL.outline : WOOL.edge,
      shadow: PAINT.shadow,
    })
    for (const { x, y, r, fill } of blobs) {
      pen.fillStyle = fill
      pen.beginPath()
      pen.arc(x, y, r, 0, FULL_TURN)
      pen.fill()
    }
    pen.strokeStyle = WOOL.horn
    pen.lineWidth = 3
    pen.lineCap = 'round'
    for (const { from, to } of horns) {
      pen.beginPath()
      pen.moveTo(...from)
      pen.lineTo(...to)
      pen.stroke()
    }
    return canvas
  })
}

function paintDog(pen: Pen, coat: Coat, wag: number) {
  pen.fillStyle = PAINT.shadow
  pen.beginPath()
  pen.ellipse(DOG_SHADOW.x, DOG_SHADOW.y, DOG_SHADOW.rx, DOG_SHADOW.ry, 0, 0, FULL_TURN)
  pen.fill()
  pen.lineWidth = 7
  pen.lineCap = 'round'
  for (const { path, colour, isStroke } of dogShape(wag)) {
    pen.fillStyle = coat[colour]
    pen.strokeStyle = coat[colour]
    if (isStroke)
      pen.stroke(new Path2D(path))
    else
      pen.fill(new Path2D(path))
  }
}

function paintCar(pen: Pen, field: Field, flock: Flock) {
  if (!flock.car)
    return
  const { x, y, heading, isWaiting } = flock.car
  const { length, width } = carSize(field)
  pen.save()
  pen.translate(x, y)
  pen.scale(heading * length / 58, width / 27)
  const part = (fill: string, left: number, top: number, wide: number, tall: number, round: number) => {
    pen.fillStyle = fill
    pen.beginPath()
    pen.roundRect(left, top, wide, tall, round)
    pen.fill()
  }
  part(PAINT.shadow, -27, -10, 58, 27, 8)
  part(PAINT.car, -29, -13.5, 58, 27, 8)
  part(PAINT.glass, 4, -11, 9, 22, 3)
  part(PAINT.glass, -21, -10, 6, 20, 3)
  part(PAINT.carRoof, -14, -10.5, 18, 21, 4)
  part(PAINT.lamp, 25, -11, 4, 6, 2)
  part(PAINT.lamp, 25, 5, 4, 6, 2)
  if (isWaiting) {
    // Its brake lights are on while it waits.
    part(PAINT.carRoof, -30, -11, 3, 6, 1.5)
    part(PAINT.carRoof, -30, 5, 3, 6, 1.5)
  }
  pen.restore()
}

/** Draws a field and everything in it. The ground is drawn once; the sheep are stamped from pictures drawn once. */
export function createPainter(canvas: HTMLCanvasElement, first: { field: Field, flock: Flock, look: Look }): Painter {
  const pen = canvas.getContext('2d')!
  let { field, flock, look } = first
  let room: Room | null = null
  let pixels = 1
  let view: View | null = null
  let ground: HTMLCanvasElement | null = null
  let sheep: HTMLCanvasElement[][] = []
  let sheepSize = 0
  let facing = new Float32Array(0)
  let order: number[] = []
  let dogFacing = 0
  let ran = 0

  function takePositions() {
    order = Array.from({ length: flock.count }, (_, i) => i)
    // Nobody lines up to be counted: each starts facing its own way.
    facing = Float32Array.from(order, i => (i * 2.4) % FULL_TURN)
    dogFacing = 0
  }

  function redrawGround() {
    if (!room)
      return
    view = viewOf(field, room)
    let hiddenPen: Pen
    [ground, hiddenPen] = hiddenCanvas(room.width * pixels, room.height * pixels)
    paintGround(hiddenPen, field, view, pixels)
  }

  function redrawSheep() {
    if (!view)
      return
    // Drawn a little bigger than the field alone would make them, or 300 of them are specks.
    sheepSize = view.zoom * field.scale ** -0.86
    sheep = [0, 1, 2].map(kind => drawSheepPictures(kind, sheepSize * pixels, look.outline))
  }

  function stampSheep(seconds: number) {
    const { x, y, vx, vy, kind } = flock
    const turning = 1 - Math.exp(-TURN_RATE * seconds)
    order.sort((a, b) => y[a] - y[b])
    for (const i of order) {
      if (seconds > 0 && vx[i] * vx[i] + vy[i] * vy[i] > SHEEP_STILL * SHEEP_STILL) {
        const away = Math.atan2(vy[i], vx[i]) - facing[i]
        facing[i] += (away - Math.round(away / FULL_TURN) * FULL_TURN) * turning
      }
      const turn = ((Math.round(facing[i] / FULL_TURN * TURNS) % TURNS) + TURNS) % TURNS
      const picture = sheep[kind[i]][turn]
      const across = picture.width / pixels / view!.scale
      pen.drawImage(picture, x[i] - across / 2, y[i] - across / 2, across, across)
    }
  }

  function stampDog(seconds: number) {
    const { x, y, vx, vy } = flock.dog
    const speed = Math.sqrt(vx * vx + vy * vy)
    if (speed > DOG_STILL)
      dogFacing = Math.atan2(vy, vx) + Math.PI / 2
    ran += speed > DOG_STILL ? seconds : 0
    const size = (0.62 + 0.38 / field.scale) * 0.9 * field.scale
    pen.save()
    pen.translate(x, y)
    if (look.ring) {
      pen.strokeStyle = PAINT.ring
      pen.lineWidth = 3 * field.scale
      pen.beginPath()
      pen.arc(0, 0, FLOCK.panic, 0, FULL_TURN)
      pen.stroke()
    }
    pen.rotate(dogFacing)
    pen.scale(size, size)
    paintDog(pen, look.coat, speed > DOG_STILL ? 3 + Math.sin(ran * 14) * 6 : 0)
    pen.restore()
  }

  takePositions()

  return {
    resize(next, dots) {
      room = next
      pixels = dots
      canvas.width = Math.max(1, Math.round(room.width * pixels))
      canvas.height = Math.max(1, Math.round(room.height * pixels))
      redrawGround()
      redrawSheep()
    },
    show(nextField, nextFlock) {
      field = nextField
      flock = nextFlock
      takePositions()
      redrawGround()
      redrawSheep()
    },
    setLook(next) {
      const isRedrawn = next.outline !== look.outline
      look = next
      if (isRedrawn)
        redrawSheep()
    },
    paint({ seconds, dusk, isShut = false, closer = 0, shake }) {
      if (!view || !ground)
        return
      pen.setTransform(1, 0, 0, 1, 0, 0)
      if (closer > 0 || shake) {
        // The camera comes in on the dog, and goes back from there.
        const zoom = 1 + closer
        const eye = { x: (view.left + flock.dog.x * view.scale) * pixels, y: (view.top + flock.dog.y * view.scale) * pixels }
        pen.setTransform(zoom, 0, 0, zoom, eye.x * (1 - zoom) + (shake?.x ?? 0) * pixels, eye.y * (1 - zoom) + (shake?.y ?? 0) * pixels)
      }
      const camera = pen.getTransform()
      pen.drawImage(ground, 0, 0)
      pen.transform(pixels * view.scale, 0, 0, pixels * view.scale, pixels * view.left, pixels * view.top)
      if (isShut) {
        pen.save()
        pen.scale(field.scale, field.scale)
        paintShutGate(pen, field)
        pen.restore()
      }
      paintCar(pen, field, flock)
      stampSheep(seconds)
      stampDog(seconds)
      if (dusk > 0) {
        pen.setTransform(camera)
        pen.globalAlpha = Math.min(1, dusk) * 0.38
        pen.fillStyle = PAINT.dusk
        pen.fillRect(-canvas.width, -canvas.height, canvas.width * 3, canvas.height * 3)
        pen.globalAlpha = 1
      }
    },
    view: () => view,
  }
}
