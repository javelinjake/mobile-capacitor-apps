import type { Boast } from './boast'
import { NUMBERS } from '@ld/half-time-core'
import { BULB_CAP, BULB_OUTLINE, LIGHTS } from '@/components/Bulbs'
import { hertzPath, hertzY } from '@/components/charts/scale'
import { BOLT } from '@/components/logo-bolt'

/** The picture is the card on the daily screen, three times the size and with a navy border instead of round corners. */
const WIDTH = 390
const HEIGHT = 440
const SCALE = 3
const EDGE = 36
const RIGHT = WIDTH - EDGE
const CHART = { top: 138, width: WIDTH - EDGE * 2, height: 120 }

type Pen = CanvasRenderingContext2D

/** The colours come from the theme, so the picture is in the colour-safe set when the game is. */
function themeColour(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()
}

function setFont(pen: Pen, size: number, weight: number, tightness = 0) {
  pen.font = `${weight} ${size}px "Lexend Variable", sans-serif`
  // Not in every web view. Without it the words are a hair wider.
  if ('letterSpacing' in pen)
    pen.letterSpacing = `${tightness * size}px`
}

function drawLogo(pen: Pen, left: number, base: number) {
  const size = 31
  setFont(pen, size, 800, -0.045)
  pen.fillStyle = themeColour('base-100')
  pen.fillText('half', left, base)
  const boltAt = left + pen.measureText('half').width + size * 0.02
  pen.save()
  pen.translate(boltAt, base - size * 0.5)
  pen.scale(size * 0.36 / 40, size * 0.36 / 40)
  pen.fillStyle = themeColour('alarm')
  pen.fill(new Path2D(BOLT))
  pen.restore()
  pen.fillStyle = themeColour('base-100')
  pen.fillText('time', boltAt + size * 0.38, base)
}

function drawChart(pen: Pen, hertz: readonly number[]) {
  const { top, width, height } = CHART
  pen.save()
  pen.translate(EDGE, top)
  pen.beginPath()
  pen.roundRect(0, 0, width, height, 10)
  pen.clip()
  pen.fillStyle = themeColour('paper')
  pen.fillRect(0, 0, width, height)
  pen.fillStyle = themeColour('steady-band')
  const bandTop = hertzY(NUMBERS.PERFECT + NUMBERS.STEADY_WITHIN, height)
  pen.fillRect(0, bandTop, width, hertzY(NUMBERS.PERFECT - NUMBERS.STEADY_WITHIN, height) - bandTop)
  pen.lineWidth = 3
  pen.setLineDash([7, 6])
  pen.strokeStyle = themeColour('alarm')
  pen.stroke(new Path2D(`M0 ${hertzY(NUMBERS.BLACKOUT_BELOW, height)}H${width}`))
  pen.setLineDash([])
  pen.lineWidth = 3.5
  pen.lineJoin = 'round'
  pen.lineCap = 'round'
  pen.strokeStyle = themeColour('night')
  pen.stroke(new Path2D(hertzPath(hertz, { width, height })))
  pen.restore()
}

function drawBulb(pen: Pen, left: number, top: number, isLit: boolean) {
  const outline = new Path2D(BULB_OUTLINE)
  pen.save()
  pen.translate(left, top)
  pen.scale(34 / 24, 34 / 24)
  pen.strokeStyle = themeColour(isLit ? 'filament-edge' : 'unlit-night')
  if (isLit) {
    pen.fillStyle = themeColour('filament')
    pen.fill(outline)
  }
  pen.lineJoin = 'round'
  pen.lineCap = 'round'
  pen.lineWidth = 2.5
  pen.stroke(outline)
  pen.lineWidth = 3
  pen.stroke(new Path2D(BULB_CAP))
  pen.restore()
}

/** Breaks a line of words so that none is wider than the picture. */
function wrap(pen: Pen, words: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of words.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (line && pen.measureText(longer).width > width) {
      lines.push(line)
      line = word
    }
    else {
      line = longer
    }
  }
  return [...lines, line]
}

/** Draws the share picture and gives it back as a PNG. */
export async function drawPicture(boast: Boast): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * SCALE
  canvas.height = HEIGHT * SCALE
  const pen = canvas.getContext('2d')
  if (!pen)
    throw new Error('This phone cannot draw the picture')
  // A canvas does not wait for a font the way the page does.
  await document.fonts.load('800 28px "Lexend Variable"')
  pen.scale(SCALE, SCALE)

  pen.fillStyle = themeColour('night')
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  drawLogo(pen, EDGE, 62)

  pen.fillStyle = themeColour('base-100')
  pen.textAlign = 'right'
  setFont(pen, 16, 600)
  pen.fillText(boast.about, RIGHT, 60)
  pen.textAlign = 'left'
  setFont(pen, 28, 800, -0.02)
  pen.fillText(boast.title, EDGE, 116, CHART.width)

  drawChart(pen, boast.hertz)
  for (let light = 0; light < LIGHTS; light++)
    drawBulb(pen, EDGE + light * 37, 276, light < boast.won)

  pen.fillStyle = themeColour('base-100')
  pen.textAlign = 'right'
  setFont(pen, 17, 600)
  pen.fillText(`${boast.steady}% steady`, RIGHT, 302)
  pen.textAlign = 'left'
  setFont(pen, 17, 500)
  wrap(pen, boast.line, CHART.width).forEach((line, index) => pen.fillText(line, EDGE, 354 + index * 24))

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The picture came out empty')), 'image/png')
  })
}
