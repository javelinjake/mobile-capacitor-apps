import type { PersonId } from '@ld/flea-market-core'
import { canvasToPng } from '@ld/utils/image/picture'
import { standing } from '@/components/art/people'
import { crowdFor } from '@/components/hall/crowd'
import { hallFile } from '@/components/hall/hall-file'
import { layersFor, PEOPLE } from '@/components/hall/layers'

/** The hall’s files are 640 units across and 670 down, starting 125 to the left of the middle part and 70 above it. */
const ART = { across: 640, down: 670, left: 125, above: 70 }
/** A little taller than square, which every chat app shows whole. */
const WIDTH = 1080
const HEIGHT = 1290
/** How much of the hall is in it: a little more than the middle, so nobody is cut in half. */
const UNITS_ACROSS = 430
const SCALE = WIDTH / UNITS_ACROSS
const HALL_HEIGHT = 1130

type Pen = CanvasRenderingContext2D

function colours() {
  const style = getComputedStyle(document.documentElement)
  return (name: string) => style.getPropertyValue(`--color-${name}`).trim()
}

async function load(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

/** Draws something at a place in the hall’s own units. */
function putAt(pen: Pen, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const left = WIDTH / 2 + (x - 195) * SCALE
  pen.drawImage(image, left, (y + 42) * SCALE, width * SCALE, height * SCALE)
}

interface HallToDraw { day: number, jobsDone: number, soldTo: Partial<Record<PersonId, number>>, words: string }

/** The hall as a picture to send, from the same files the game shows. */
export async function drawHall({ day, jobsDone, soldTo, words }: HallToDraw): Promise<Blob> {
  await Promise.all([document.fonts.load('800 40px "Sansita Swashed"'), document.fonts.load('700 40px "Cabin"')])
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const pen = canvas.getContext('2d')
  if (!pen)
    throw new Error('This phone can’t draw the picture.')
  const colour = colours()

  const sky = pen.createLinearGradient(0, 0, 0, HALL_HEIGHT / 2)
  sky.addColorStop(0, colour('sky'))
  sky.addColorStop(1, colour('sky-low'))
  pen.fillStyle = sky
  pen.fillRect(0, 0, WIDTH, HALL_HEIGHT)

  const crowd = [...crowdFor({ day, jobsDone, soldTo })].sort((a, b) => a.feet - b.feet)
  const [layers, people] = await Promise.all([
    Promise.all(layersFor(jobsDone).map(async ({ file }) => ({ file, image: file === PEOPLE ? null : await load(hallFile(file)) }))),
    Promise.all(crowd.map(async stander => ({ ...stander, image: await load(standing(stander.who)) }))),
  ])
  for (const { image } of layers) {
    if (image)
      putAt(pen, image, -ART.left, -ART.above, ART.across, ART.down)
    else
      people.forEach(({ image: person, across, feet }) => putAt(pen, person, across - 27, feet - 100, 54, 100))
  }

  pen.fillStyle = colour('awning')
  pen.fillRect(0, HALL_HEIGHT, WIDTH, HEIGHT - HALL_HEIGHT)
  pen.fillStyle = colour('cream')
  pen.font = '800 76px "Sansita Swashed"'
  pen.fillText('Flea Market', 48, HALL_HEIGHT + 104)
  pen.font = '700 40px "Cabin"'
  pen.textAlign = 'right'
  pen.fillText(words, WIDTH - 48, HALL_HEIGHT + 100)
  return canvasToPng(canvas)
}
