import type { Caption } from './caption'
import { ROOM } from '@/components/faces/palette'

const TITLE_FONT = '700 38px "DM Sans"'
const BOAST_FONT = '400 62px "Rozha One"'
const SIGNATURE_FONT = '700 36px "DM Sans"'

/** The drawing as a picture the canvas can use. */
async function pictureOf(art: SVGSVGElement): Promise<HTMLImageElement> {
  const text = new XMLSerializer().serializeToString(art)
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`
  await image.decode()
  return image
}

function write(context: CanvasRenderingContext2D, words: string, options: { font: string, colour: string, y: number, width: number }) {
  context.font = options.font
  context.fillStyle = options.colour
  context.textAlign = 'center'
  // The last value squeezes a very long line to fit, so nothing runs off the edge.
  context.fillText(words, options.width / 2, options.y, options.width - 80)
}

/**
 * The share picture as a PNG, 1080 by 1200. The art comes from the page as an SVG, and the words are written on top
 * here, because a picture inside a picture cannot use the page's typefaces.
 */
export async function drawPicture(art: SVGSVGElement, caption: Caption): Promise<Blob> {
  const width = Number(art.getAttribute('width'))
  const height = Number(art.getAttribute('height'))
  const [image] = await Promise.all([
    pictureOf(art),
    ...[TITLE_FONT, BOAST_FONT, SIGNATURE_FONT].map(font => document.fonts.load(font)),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context)
    throw new Error('This browser cannot draw the picture.')
  context.drawImage(image, 0, 0, width, height)
  write(context, caption.title, { font: TITLE_FONT, colour: ROOM.tablecloth, y: 76, width })
  write(context, caption.boast, { font: BOAST_FONT, colour: ROOM.tablecloth, y: 938, width })
  write(context, caption.signature, { font: SIGNATURE_FONT, colour: ROOM.candle, y: 1144, width })

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The picture could not be saved.')), 'image/png')
  })
}
