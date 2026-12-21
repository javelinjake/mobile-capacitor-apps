import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, describe, it } from 'node:test'
import sharp from 'sharp'
import { pixelBounds, pixelLogo, pixelSceneIcon, pixelSvg, readPixelGrid, withoutColours } from './pixel'

const dir = mkdtempSync(path.join(tmpdir(), 'ld-pixel-'))
after(() => rmSync(dir, { recursive: true, force: true }))

/** A 3 × 2 picture drawn at 4 screen pixels a pixel: red red (clear) / (clear) blue blue. */
async function picture() {
  const file = path.join(dir, 'art.png')
  const px = (r: number, g: number, b: number, a: number) => [r, g, b, a]
  const art = [
    [px(255, 0, 0, 255), px(255, 0, 0, 255), px(0, 0, 0, 0)],
    [px(0, 0, 0, 0), px(0, 0, 255, 255), px(0, 0, 255, 255)],
  ]
  const data = Buffer.alloc(12 * 8 * 4)
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 12; x++)
      data.set(art[Math.floor(y / 4)]![Math.floor(x / 4)]!, (y * 12 + x) * 4)
  }
  await sharp(data, { raw: { width: 12, height: 8, channels: 4 } }).png().toFile(file)
  return file
}

describe('pixel art', () => {
  it('reads one square per art pixel and joins runs of a colour on a row', async () => {
    const grid = await readPixelGrid(await picture(), 4)
    assert.equal(grid.cols, 3)
    assert.equal(grid.rows, 2)
    assert.deepEqual(grid.runs, [
      { x: 0, y: 0, w: 2, colour: '#ff0000' },
      { x: 1, y: 1, w: 2, colour: '#0000ff' },
    ])
    assert.deepEqual(pixelBounds(grid), { x: 0, y: 0, w: 3, h: 2 })
  })

  it('leaves out the pixels of a colour, for a hole in a silhouette', async () => {
    const grid = await readPixelGrid(await picture(), 4)
    assert.deepEqual(withoutColours(grid, ['#0000FF']).runs, [{ x: 0, y: 0, w: 2, colour: '#ff0000' }])
  })

  it('draws sharp squares, in one colour when asked', async () => {
    const grid = await readPixelGrid(await picture(), 4)
    const svg = pixelSvg(grid, 10)
    assert.match(svg, /shape-rendering="crispEdges"/)
    assert.match(svg, /<rect x="0" y="0" width="20" height="10" fill="#ff0000"\/>/)
    assert.doesNotMatch(pixelSvg(grid, 10, 0, 0, '#000000'), /#ff0000/)
  })

  it('fills the icon with the picture, and keeps the emblem inside the safe circle', async () => {
    const grid = await readPixelGrid(await picture(), 4)
    const icon = pixelSceneIcon({ scene: grid, emblem: grid })
    assert.doesNotMatch(icon({ safeRadius: null, ground: '#123456' }), /#123456/)
    const masked = icon({ safeRadius: 0.3, ground: null })
    // The emblem's half diagonal (3 × 2 pixels) is the safe radius: 0.3 × 1024.
    const size = (0.3 * 1024) / (Math.hypot(3, 2) / 2)
    assert.match(masked, new RegExp(`width="${Number((2 * size).toFixed(2))}"`))
    assert.doesNotMatch(masked, /<rect width="1024"/)
  })

  it('sizes a logo like a word at a font size', async () => {
    const logo = pixelLogo({ grid: await readPixelGrid(await picture(), 4), label: 'Art', mono: '#000000', pixelsPerEm: 2 })
    assert.equal(logo.widthPerEm, 1.5)
    assert.deepEqual(logo.draw(20, { shadow: true }).bounds, { x: 0, y: 0, w: 30, h: 20 })
  })
})
