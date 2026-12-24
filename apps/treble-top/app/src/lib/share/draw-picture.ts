import type { Game, LandlordId, MatId, MatKind } from '@ld/treble-top-core'
import { landlordOf, matById, MATCHES_IN_A_RUN, resultOf, sayNight } from '@ld/treble-top-core'
import { canvasToPng, wrapWords } from '@ld/utils/image/picture'
import { FACES } from '@/components/art/faces'
import { MAT_FACES } from '@/components/art/mat-faces'
import { dateName } from '@/lib/clock'

/** Square, and as sharp as any chat app shows a picture. */
const SIZE = 1080
const EDGE = 84
const BIG = '"Bowlby One"'
const PLAIN = '"Rubik Variable"'

type Pen = CanvasRenderingContext2D

/** The game’s colours, by the names the theme gives them. */
function colours() {
  const style = getComputedStyle(document.documentElement)
  return (name: string) => style.getPropertyValue(`--color-${name}`).trim()
}
type Colour = ReturnType<typeof colours>

function drawWall(pen: Pen, colour: Colour) {
  pen.fillStyle = colour('wall')
  pen.fillRect(0, 0, SIZE, SIZE)
  pen.fillStyle = colour('stripe')
  for (let x = 0; x < SIZE; x += SIZE / 7)
    pen.fillRect(x, 0, SIZE / 14, SIZE)
}

function drawLogo(pen: Pen, colour: Colour) {
  pen.save()
  pen.transform(1, Math.tan(-5 * Math.PI / 180), 0, 1, EDGE, 190)
  pen.font = `104px ${BIG}`
  for (const [away, name] of [[18, 'bed-green'], [12, 'gold'], [6, 'bed-red'], [0, 'cream']] as const) {
    pen.fillStyle = colour(name)
    pen.fillText('TREBLE TOP', away, away)
  }
  pen.restore()
}

function drawDisc(pen: Pen, x: number, y: number, radius: number, fill: string) {
  pen.fillStyle = fill
  pen.beginPath()
  pen.arc(x, y, radius, 0, Math.PI * 2)
  pen.fill()
}

async function drawFace(pen: Pen, colour: Colour, landlord: LandlordId, x: number, y: number, radius: number) {
  const image = new Image()
  image.src = FACES[landlord]
  await image.decode()
  pen.save()
  drawDisc(pen, x, y, radius, colour('gold'))
  pen.clip()
  const width = radius * 1.88
  pen.drawImage(image, x - width / 2, y - radius * 0.88, width, width * 124 / 120)
  pen.restore()
}

const MAT_COLOURS: Record<MatKind, string> = { board: 'mat-board', dart: 'mat-dart', score: 'mat-score', luck: 'mat-luck' }

function drawMat(pen: Pen, colour: Colour, id: MatId, x: number, y: number, radius: number) {
  const { kind } = matById(id)
  const { mark, size } = MAT_FACES[id]
  const scale = radius / 36
  drawDisc(pen, x, y, radius, colour('cream'))
  drawDisc(pen, x, y, radius * 0.86, colour(MAT_COLOURS[kind]))
  pen.fillStyle = colour(kind === 'score' ? 'ink' : 'cream')
  pen.font = `${size * scale}px ${BIG}`
  pen.textAlign = 'center'
  pen.fillText(mark, x, y + size * 0.36 * scale)
  pen.textAlign = 'left'
}

function drawMats(pen: Pen, colour: Colour, mats: readonly MatId[]) {
  const radius = 52
  const step = Math.min(radius * 2 + 14, (SIZE - EDGE * 2 - radius * 2) / Math.max(1, mats.length - 1))
  mats.forEach((id, place) => drawMat(pen, colour, id, EDGE + radius + place * step, 868, radius))
}

/** Tonight’s score as a picture. It gives nothing away about which mats were on offer, only which were taken. */
export async function drawPicture({ date, game }: { date: string, game: Game }): Promise<Blob> {
  await Promise.all([document.fonts.load(`40px ${BIG}`), document.fonts.load(`700 40px ${PLAIN}`)])
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const pen = canvas.getContext('2d')
  if (!pen)
    throw new Error('This phone can’t draw the picture.')
  const colour = colours()
  const result = resultOf(game)
  const { landlords, mats } = game.run
  const isWon = result.matchesWon >= MATCHES_IN_A_RUN

  drawWall(pen, colour)
  drawLogo(pen, colour)

  pen.fillStyle = colour('panel')
  pen.beginPath()
  pen.roundRect(EDGE, 284, SIZE - EDGE * 2, 440, 56)
  pen.fill()
  const landlord = landlordOf(game.run)
  const left = landlord ? EDGE + 360 : EDGE + 60
  if (landlord)
    await drawFace(pen, colour, landlord.id, EDGE + 188, 504, 136)
  pen.fillStyle = colour('gold')
  pen.font = `128px ${BIG}`
  pen.fillText(`${result.matchesWon} of ${MATCHES_IN_A_RUN}`, left, 488)
  pen.fillStyle = colour('cream')
  pen.font = `700 48px ${PLAIN}`
  const said = isWon ? `Won it in ${sayNight(result, landlords)}` : `I ${sayNight(result, landlords)}`
  wrapWords(said, SIZE - EDGE - 40 - left, words => pen.measureText(words).width)
    .forEach((line, place) => pen.fillText(line, left, 576 + place * 60))

  drawMats(pen, colour, mats)
  pen.fillStyle = colour('cream')
  pen.font = `600 42px ${PLAIN}`
  pen.fillText(`Tonight’s run, ${dateName(date)}`, EDGE, 1002)
  return canvasToPng(canvas)
}
