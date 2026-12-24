import type { FrontPageWords } from './front-page'
import { canvasToPng, svgToImage, wrapWords } from '@ld/utils/image/picture'
import { COUNCIL } from '@/components/palette'
import { MASTHEAD, PRICE } from './front-page'

/** The size phones share full screen. */
const PICTURE = { width: 1080, height: 1920 }
const PAGE = { width: 980, margin: 50, top: 70, tallest: 1580 }
const INNER = PAGE.width - PAGE.margin * 2

const TYPED = '"Special Elite"'
const PLAIN = '"Public Sans"'

type Context = CanvasRenderingContext2D

interface TextStyle { font: string, size: number, weight: number, lineHeight: number, x?: number, width?: number }

function newCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context)
    throw new Error('This browser can’t draw pictures.')
  return { canvas, context }
}

/** Writes a paragraph with its top at `y`, and says where it ended. */
function write(context: Context, text: string, y: number, { font, size, weight, lineHeight, x = PAGE.margin, width = INNER }: TextStyle): number {
  context.font = `${weight} ${size}px ${font}`
  context.fillStyle = COUNCIL.ink
  context.textAlign = 'left'
  context.textBaseline = 'alphabetic'
  const lines = wrapWords(text, width, words => context.measureText(words).width)
  lines.forEach((line, index) => context.fillText(line, x, y + size * 0.8 + index * size * lineHeight))
  return y + lines.length * size * lineHeight
}

function rule(context: Context, y: number, thickness: number): number {
  context.fillStyle = COUNCIL.ink
  context.fillRect(PAGE.margin, y, INNER, thickness)
  return y + thickness
}

function drawMasthead(context: Context, month: string): number {
  const top = 44
  write(context, month, top, { font: PLAIN, size: 38, weight: 600, lineHeight: 1 })
  context.textAlign = 'right'
  context.fillText(PRICE, PAGE.margin + INNER, top + 38 * 0.8)

  const upper = rule(context, top + 56, 10)
  context.font = `400 116px ${TYPED}`
  context.textAlign = 'center'
  context.fillText(MASTHEAD, PAGE.width / 2, upper + 116, INNER)
  return rule(context, upper + 150, 10)
}

/** The Echo has one ink. A canvas filter would do this, but not on an iPhone. */
function printInGrey(context: Context, y: number, height: number) {
  const pixels = context.getImageData(PAGE.margin, y, INNER, height)
  const { data } = pixels
  for (let i = 0; i < data.length; i += 4) {
    const grey = data[i]! * 0.299 + data[i + 1]! * 0.587 + data[i + 2]! * 0.114
    data.fill(grey, i, i + 3)
  }
  context.putImageData(pixels, PAGE.margin, y)
}

/** Fills the box from edge to edge, losing the top of the picture first: the birds stand at the bottom. */
function drawPhoto(context: Context, photo: HTMLImageElement, y: number, height: number): number {
  const scale = Math.max(INNER / photo.naturalWidth, height / photo.naturalHeight)
  const width = INNER / scale
  const tall = height / scale
  context.drawImage(photo, (photo.naturalWidth - width) / 2, photo.naturalHeight - tall, width, tall, PAGE.margin, y, INNER, height)
  printInGrey(context, y, height)
  return y + height
}

/** Draws the whole page, with everything under the masthead at `scale`, and says how tall it came out. */
function drawPage(context: Context, words: FrontPageWords, photo: HTMLImageElement, scale: number): number {
  context.fillStyle = COUNCIL.newsprint
  context.fillRect(0, 0, PAGE.width, PAGE.tallest)

  let y = drawMasthead(context, words.month) + 38
  y = write(context, words.headline, y, { font: PLAIN, size: 104 * scale, weight: 800, lineHeight: 1.03 }) + 22
  const shape = Math.min(photo.naturalHeight / photo.naturalWidth, 0.8)
  y = drawPhoto(context, photo, Math.round(y), Math.round(INNER * shape * scale)) + 30
  y = write(context, words.story, y, { font: PLAIN, size: 46 * scale, weight: 500, lineHeight: 1.38 }) + 16
  y = rule(context, y, 5) + 30

  const width = (INNER - 50) / 2
  const ends = words.small.map(({ title, text }, index) => {
    const x = PAGE.margin + index * (width + 50)
    const under = write(context, title, y, { font: PLAIN, size: 48 * scale, weight: 800, lineHeight: 1.15, x, width })
    return write(context, text, under + 10, { font: PLAIN, size: 42 * scale, weight: 500, lineHeight: 1.35, x, width })
  })
  return Math.max(...ends) + 34
}

/** Makes the type smaller until the whole page fits. A long headline gets a smaller one, as in any newspaper. */
function drawPageToFit(context: Context, words: FrontPageWords, photo: HTMLImageElement): number {
  for (let scale = 1; scale > 0.6; scale -= 0.04) {
    const height = drawPage(context, words, photo, scale)
    if (height <= PAGE.tallest)
      return height
  }
  return PAGE.tallest
}

function drawSign(context: Context) {
  context.save()
  context.translate(PICTURE.width / 2, 1782)
  context.rotate(-0.035)
  context.fillStyle = COUNCIL.paper
  context.strokeStyle = COUNCIL.ink
  context.lineWidth = 6
  context.fillRect(-390, -64, 780, 128)
  context.strokeRect(-390, -64, 780, 128)
  context.fillStyle = COUNCIL.ink
  context.font = `400 68px ${TYPED}`
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  context.fillText('Any Other Business', 0, 28, 730)
  context.restore()
}

/** The front page as a picture, 1080 by 1920. `picture` is the drawing on the screen, which is used as it stands. */
export async function drawFrontPage(words: FrontPageWords, picture: SVGSVGElement): Promise<Blob> {
  const [photo] = await Promise.all([
    svgToImage(new XMLSerializer().serializeToString(picture)),
    document.fonts.load(`400 40px ${TYPED}`),
    ...[500, 600, 800].map(weight => document.fonts.load(`${weight} 40px ${PLAIN}`)),
  ])
  const page = newCanvas(PAGE.width, PAGE.tallest)
  const height = drawPageToFit(page.context, words, photo)

  const { canvas, context } = newCanvas(PICTURE.width, PICTURE.height)
  context.fillStyle = COUNCIL.chamber
  context.fillRect(0, 0, PICTURE.width, PICTURE.height)
  context.save()
  // Lying on the table, very slightly crooked, in the middle of the space above the sign.
  context.translate(PICTURE.width / 2, PAGE.top + PAGE.tallest / 2)
  context.rotate(-0.0105)
  context.fillStyle = COUNCIL.shade
  context.fillRect(-PAGE.width / 2, -height / 2 + 26, PAGE.width, height)
  context.drawImage(page.canvas, 0, 0, PAGE.width, height, -PAGE.width / 2, -height / 2, PAGE.width, height)
  context.restore()
  drawSign(context)
  return canvasToPng(canvas)
}
