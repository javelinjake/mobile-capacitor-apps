import type { Ticket } from '@ld/the-queue-core'
import type { Colour, Shape } from '@/components/person-shapes'
import { ticketRows, writeTicketNumber } from '@ld/the-queue-core'
import { BODY, carriedBy, ON_THE_TICKET } from '@/components/person-shapes'

/** The ticket on its own, on ink, three times the size it is on screen. */
const SCALE = 3
const TICKET = { left: 28, top: 32, width: 334, padding: 20 }
const WIDTH = TICKET.left * 2 + TICKET.width
const INSIDE = TICKET.width - TICKET.padding * 2
const STAMP = { width: 236, height: 90, right: 30, below: 28 }
const LINE = 29

type Pen = CanvasRenderingContext2D

const themeColour = (name: Colour) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()

function setFont(pen: Pen, size: number, weight: number, tightness = 0) {
  pen.font = `${weight} ${size}px "Overpass Variable", sans-serif`
  // Not in every web view. Without it the words are a hair wider.
  if ('letterSpacing' in pen)
    pen.letterSpacing = `${tightness * size}px`
}

/** Breaks a line so that none of it is wider than the ticket, in the middle of a word only if the word is too wide itself. */
function wrap(pen: Pen, words: string): string[] {
  const fits = (line: string) => pen.measureText(line).width <= INSIDE
  const lines = ['']
  for (const word of words.split(' ')) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word
    if (fits(longer)) {
      lines[lines.length - 1] = longer
      continue
    }
    if (lines.at(-1))
      lines.push('')
    for (const letter of word) {
      if (!fits(lines.at(-1)! + letter))
        lines.push('')
      lines[lines.length - 1] += letter
    }
  }
  return lines
}

function drawShape(pen: Pen, { d, fill, stroke, strokeWidth }: Shape) {
  const path = new Path2D(d)
  if (fill) {
    pen.fillStyle = themeColour(fill)
    pen.fill(path)
  }
  if (stroke) {
    pen.strokeStyle = themeColour(stroke)
    pen.lineWidth = strokeWidth ?? 1
    pen.stroke(path)
  }
}

function drawPeople(pen: Pen, top: number) {
  ON_THE_TICKET.forEach((look, index) => {
    pen.save()
    pen.translate(16 + index * 26.5, top + 56)
    pen.scale(0.95, 0.95)
    drawShape(pen, { d: BODY, fill: 'ink' })
    carriedBy(look).forEach(shape => drawShape(pen, shape))
    pen.restore()
  })
}

function drawStamp(pen: Pen, bottom: number) {
  pen.save()
  pen.translate(TICKET.width - STAMP.right - STAMP.width / 2, bottom + STAMP.below - STAMP.height / 2)
  pen.rotate(-7.5 * Math.PI / 180)
  pen.beginPath()
  pen.roundRect(-STAMP.width / 2 + 3.5, -STAMP.height / 2 + 3.5, STAMP.width - 7, STAMP.height - 7, 7)
  pen.globalAlpha = 0.9
  pen.fillStyle = themeColour('white')
  pen.fill()
  pen.globalAlpha = 1
  pen.lineWidth = 7
  pen.strokeStyle = themeColour('door')
  pen.stroke()
  pen.fillStyle = themeColour('door')
  pen.textAlign = 'center'
  setFont(pen, 31, 900, -0.02)
  pen.fillText('JOIN THE', 0, -4)
  pen.fillText('BACK', 0, 27)
  pen.restore()
}

/** Draws the ticket and gives it back as a PNG. Nothing leaves the phone until the player picks where it goes. */
export async function drawTicket(ticket: Ticket): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  if (!pen)
    throw new Error('This phone cannot draw the picture')
  // A canvas does not wait for a font the way the page does.
  await document.fonts.load('900 25px "Overpass Variable"')

  setFont(pen, 25, 900, -0.03)
  const rows = ticketRows(ticket).map(({ label, value }) => ({ label, lines: wrap(pen, value) }))
  const height = 54 + rows.reduce((sum, { lines }) => sum + 41 + lines.length * LINE, 0) + 3 + 14 + 58 + 24
  canvas.width = WIDTH * SCALE
  canvas.height = (height + TICKET.top * 2 + STAMP.below) * SCALE
  pen.scale(SCALE, SCALE)

  pen.fillStyle = themeColour('ink')
  pen.fillRect(0, 0, WIDTH, canvas.height / SCALE)
  pen.translate(TICKET.left + TICKET.width / 2, TICKET.top + height / 2)
  pen.rotate(-1.5 * Math.PI / 180)
  pen.translate(-TICKET.width / 2, -height / 2)
  pen.fillStyle = themeColour('white')
  pen.fillRect(0, 0, TICKET.width, height)

  pen.translate(TICKET.padding, 0)
  pen.fillStyle = themeColour('ink')
  setFont(pen, 24, 900)
  pen.fillText('The Queue', 0, 40)
  pen.textAlign = 'right'
  setFont(pen, 17, 700)
  pen.fillText(writeTicketNumber(), INSIDE, 39)
  pen.textAlign = 'left'

  let top = 54
  for (const { label, lines } of rows) {
    pen.fillRect(0, top, INSIDE, 3)
    setFont(pen, 16, 700)
    pen.fillText(label, 0, top + 26)
    setFont(pen, 25, 900, -0.03)
    lines.forEach((line, index) => pen.fillText(line, 0, top + 52 + index * LINE))
    top += 41 + lines.length * LINE
  }
  pen.fillRect(0, top, INSIDE, 3)
  drawPeople(pen, top + 17)
  pen.translate(-TICKET.padding, 0)
  drawStamp(pen, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The picture came out empty')), 'image/png')
  })
}
